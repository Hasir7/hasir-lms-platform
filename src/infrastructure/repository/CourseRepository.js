const {Course}=require('../../domain/courses/Course');
class CourseRepository {
  constructor(database){this.db=database.db;}
  all(){return this.db.prepare('SELECT * FROM courses ORDER BY id').all().map(row=>new Course(row));}
  find(id){const row=this.db.prepare('SELECT * FROM courses WHERE id = ?').get(id);return row?new Course(row):null;}
  lessons(courseId){return this.db.prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY id').all(courseId);}
  add(course){
    const result=this.db.prepare('INSERT INTO courses (title,description,instructor,level,duration,category,status,progress) VALUES (?,?,?,?,?,?,?,?)')
      .run(course.title,course.description,course.instructor,course.level,course.duration,course.category,course.status,course.progress);
    return this.find(result.lastInsertRowid);
  }
  addLesson({courseId,title,notes,youtubeUrl='',outcome,estimatedTime='45 min'}){
    return this.db.prepare('INSERT INTO lessons (course_id,title,notes,youtube_url,outcome,estimated_time) VALUES (?,?,?,?,?,?)')
      .run(courseId,title,notes,youtubeUrl,outcome,estimatedTime);
  }
}
module.exports=CourseRepository;
