class Course {
  constructor({id,title,description,instructor,level='Beginner',duration='6 weeks',category='Software Engineering',status='published',progress=0}){
    Object.assign(this,{id,title,description,instructor,level,duration,category,status,progress});
  }
}
class CourseBuilder {
  constructor(){ this.course={status:'draft',level:'Beginner',duration:'6 weeks',category:'Software Engineering'}; }
  withId(id){this.course.id=id;return this;} titled(title){this.course.title=title;return this;} describedBy(description){this.course.description=description;return this;} taughtBy(instructor){this.course.instructor=instructor;return this;} atLevel(level){this.course.level=level;return this;} lasting(duration){this.course.duration=duration;return this;} categorizedAs(category){this.course.category=category;return this;} build(){if(!this.course.title||!this.course.instructor) throw new Error('Title and instructor are required');return new Course(this.course);}
}
module.exports={Course,CourseBuilder};
