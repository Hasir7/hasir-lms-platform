const UserFactory=require('../src/domain/users/UserFactory');const {CourseBuilder}=require('../src/domain/courses/Course');const {PercentageStrategy,LetterGradeStrategy}=require('../src/domain/grading/GradingStrategies');const Submission=require('../src/domain/assignments/Submission');const AppConfig=require('../src/config/AppConfig');const {LegacyReportService,ReportAdapter,CourseDelivery,WebPlatform,AuthorizedService,RoleProtectedAction}=require('../src/patterns/structural');const {NotificationCenter}=require('../src/domain/notifications/NotificationCenter');const GradingService=require('../src/services/GradingService');
test('factory creates a student with learning access',()=>expect(UserFactory.create({name:'Hasir',email:'h@example.com',role:'student'}).can('learn')).toBe(true));
test('builder validates and creates a course',()=>expect(new CourseBuilder().titled('OOP').taughtBy('Teacher').build().title).toBe('OOP'));
test('grading strategies are interchangeable',()=>{expect(new PercentageStrategy().grade(8,10)).toBe(80);expect(new LetterGradeStrategy().grade(8,10)).toBe('B')});
test('submission follows valid states',()=>expect(new Submission(1).transition('submit').transition('review').transition('grade').state).toBe('graded'));
test('singleton returns the same config instance',()=>expect(AppConfig.getInstance()).toBe(AppConfig.getInstance()));
test('adapter, bridge and decorator structural patterns work',()=>{
  expect(new ReportAdapter(new LegacyReportService()).generate([1,2,3])).toBe('Legacy report: 3 records');
  expect(new CourseDelivery(new WebPlatform()).deliver({title:'OOP'})).toBe('Streaming OOP on web');
  const instructor=UserFactory.create({name:'Aisha',email:'a@example.com',role:'instructor'});
  expect(new AuthorizedService(new RoleProtectedAction('grade'),instructor).execute('grade',()=> 'allowed')).toBe('allowed');
});
test('observer notifies subscribers',()=>{
  const center=new NotificationCenter();
  const listener={update:jest.fn()};
  center.subscribe(listener);
  center.publish({message:'Assignment submitted'});
  expect(listener.update).toHaveBeenCalledWith({message:'Assignment submitted'});
});
test('grading service uses mock repositories and selected strategy',()=>{
  const assignments={gradeSubmission:jest.fn().mockReturnValue({id:7,score:80})};
  const notifications={create:jest.fn()};
  const service=new GradingService(assignments,notifications,new PercentageStrategy());
  expect(service.grade({submissionId:7,studentId:1,score:8,maxScore:10}).score).toBe(80);
  expect(assignments.gradeSubmission).toHaveBeenCalledWith({submissionId:7,score:80,feedback:'Reviewed by instructor.'});
  expect(notifications.create).toHaveBeenCalledWith(1,'Grade published: 80% (B)');
});
