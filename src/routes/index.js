const express=require('express');
const {CourseBuilder}=require('../domain/courses/Course');
const {AuthorizedService,RoleProtectedAction}=require('../patterns/structural');

function protect(user, action, work) {
  return new AuthorizedService(new RoleProtectedAction(action), user).execute(action, work);
}

function requireAuth(req, res, next) {
  if (!req.currentUser) return res.redirect('/signin');
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.currentUser || req.currentUser.role !== role) return res.status(403).send('Access denied');
    next();
  };
}

module.exports=({dashboardService,courseRepository,userRepository,assignmentRepository,notificationRepository,authService,gradingService,reportService})=>{
  const router=express.Router();
  router.get('/',requireAuth,(req,res)=>res.render('dashboard',dashboardService.execute(req.currentUser)));
  router.get('/login',(req,res)=>res.redirect('/signin'));
  router.get('/signin',(req,res)=>res.render('signin',{error:null}));
  router.post('/signin',(req,res)=>{
    try{const user=authService.login(req.body.email,req.body.password);req.session.userId=user.id;res.redirect('/');}
    catch(error){res.status(401).render('signin',{error:error.message});}
  });
  router.get('/signup',(req,res)=>res.render('signup',{error:null}));
  router.post('/signup',(req,res)=>{
    try{const user=authService.signup(req.body);req.session.userId=user.id;res.redirect('/');}
    catch(error){res.status(400).render('signup',{error:error.message});}
  });
  router.post('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/signin')));
  router.get('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/signin')));
  router.get('/courses',requireAuth,(req,res)=>res.render('courses',{courses:courseRepository.all()}));
  router.post('/courses',requireAuth,(req,res)=>{
    protect(req.currentUser,'grade',()=>{
      const course=new CourseBuilder().titled(req.body.title).describedBy(req.body.description).taughtBy(req.body.instructor||req.currentUser.name).atLevel(req.body.level).lasting(req.body.duration||'6 weeks').categorizedAs(req.body.category||'Software Engineering').build();
      courseRepository.add(course);
    });
    res.redirect('/courses');
  });
  router.get('/courses/:id',requireAuth,(req,res)=>{const course=courseRepository.find(req.params.id);if(!course)return res.status(404).render('404');res.render('course',{course,lessons:courseRepository.lessons(course.id),assignments:assignmentRepository.all().filter(item=>item.course_id===course.id)});});
  router.get('/assignments',requireAuth,(req,res)=>{
    const submissions=assignmentRepository.submissions(req.currentUser.role==='student'?{studentId:req.currentUser.id}:{});
    const assignmentResults={};
    submissions.forEach(submission=>{
      if(!assignmentResults[submission.assignment_id]) assignmentResults[submission.assignment_id]=submission;
    });
    res.render('assignments',{assignments:assignmentRepository.all(),submissions,assignmentResults});
  });
  router.post('/assignments/:id/submit',requireAuth,(req,res)=>{const submission=assignmentRepository.createSubmission({assignmentId:req.params.id,studentId:req.currentUser.id,content:req.body.content});notificationRepository.create(req.currentUser.id,submission.feedback);res.redirect(`/assignments#assignment-${req.params.id}`);});
  router.post('/submissions/:id/grade',requireAuth,(req,res)=>{protect(req.currentUser,'grade',()=>gradingService.grade({submissionId:req.params.id,studentId:Number(req.body.studentId),score:Number(req.body.score),feedback:req.body.feedback}));res.redirect('/assignments');});
  router.get('/reports',requireAuth,(req,res)=>res.render('reports',{report:reportService.summary(req.currentUser.role==='student'?{studentId:req.currentUser.id}:{}),notifications:notificationRepository.allForUser(req.currentUser.id)}));
  router.get('/admin',requireAuth,requireRole('admin'),(req,res)=>res.render('admin',{courses:courseRepository.all(),users:userRepository.all(),assignments:assignmentRepository.all(),submissions:assignmentRepository.submissions(),report:reportService.summary()}));
  router.post('/admin/lessons',requireAuth,requireRole('admin'),(req,res)=>{courseRepository.addLesson({courseId:req.body.courseId,title:req.body.title,notes:req.body.notes,youtubeUrl:req.body.youtubeUrl,outcome:req.body.outcome,estimatedTime:req.body.estimatedTime});res.redirect('/admin');});
  router.post('/admin/assignments',requireAuth,requireRole('admin'),(req,res)=>{assignmentRepository.add({courseId:req.body.courseId,title:req.body.title,problemStatement:req.body.problemStatement,starterCode:req.body.starterCode,expectedAnswer:req.body.expectedAnswer,validationKeywords:req.body.validationKeywords,dueDate:req.body.dueDate,maxScore:Number(req.body.maxScore||100)});res.redirect('/admin');});
  router.get('/api/health',(req,res)=>res.json({status:'healthy',service:'hasir-lms-platform'}));
  return router;
};
