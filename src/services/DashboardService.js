class DashboardService {
  constructor(courseRepository, reportService, notificationRepository){this.courses=courseRepository;this.reports=reportService;this.notifications=notificationRepository;}
  execute(user){const courses=this.courses.all();const stats=this.reports.summary(user?.role==='student'?{studentId:user.id}:{});return {courses,stats,activities:user?this.notifications.allForUser(user.id).map(item=>item.message):[]};}
}
module.exports=DashboardService;
