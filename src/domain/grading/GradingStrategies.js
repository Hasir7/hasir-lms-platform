class PercentageStrategy { grade(score,max){ return Math.round((score/max)*100); } }
class PassFailStrategy { grade(score,max){ return score/max>=0.5?'Pass':'Fail'; } }
class LetterGradeStrategy { grade(score,max){const p=score/max*100;return p>=90?'A':p>=75?'B':p>=60?'C':p>=50?'D':'F';} }
module.exports={PercentageStrategy,PassFailStrategy,LetterGradeStrategy};
