class User {
  #email;
  constructor({ id, name, email, role }) { this.id=id; this.name=name; this.#email=email; this.role=role; }
  get email() { return this.#email; }
  can(action) { const rules={admin:['manage','grade','learn'],instructor:['grade','learn'],student:['learn']}; return rules[this.role]?.includes(action) || false; }
}
class Student extends User { constructor(data){ super({...data,role:'student'}); } }
class Instructor extends User { constructor(data){ super({...data,role:'instructor'}); } }
module.exports={User,Student,Instructor};
