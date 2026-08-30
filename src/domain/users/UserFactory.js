const {User,Student,Instructor}=require('./User');
class UserFactory { static create(data){ if(data.role==='student') return new Student(data); if(data.role==='instructor') return new Instructor(data); return new User(data); } }
module.exports=UserFactory;
