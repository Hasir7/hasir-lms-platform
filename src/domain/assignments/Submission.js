const STATES={draft:{submit:'submitted'},submitted:{review:'under_review'},under_review:{grade:'graded'},graded:{}};
class Submission { constructor(id){this.id=id;this.state='draft';} transition(action){const next=STATES[this.state][action];if(!next) throw new Error(`Cannot ${action} a ${this.state} submission`);this.state=next;return this;} }
module.exports=Submission;
