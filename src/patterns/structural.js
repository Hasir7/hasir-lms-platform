class LegacyReportService { makeReport(data){return `Legacy report: ${data.length} records`;} }
class ReportAdapter { constructor(legacy){this.legacy=legacy;} generate(data){return this.legacy.makeReport(data);} }
class CourseDelivery { constructor(platform){this.platform=platform;} deliver(course){return this.platform.play(course);} }
class WebPlatform { play(course){return `Streaming ${course.title} on web`;} }
class AuthorizedService {
  constructor(service, user) {
    this.service = service;
    this.user = user;
  }

  execute(action, ...args) {
    if (!this.user.can(action)) throw new Error('Access denied');
    return this.service.execute(...args);
  }
}

class RoleProtectedAction {
  constructor(action) {
    this.action = action;
  }

  execute(work) {
    return work();
  }
}

module.exports={LegacyReportService,ReportAdapter,CourseDelivery,WebPlatform,AuthorizedService,RoleProtectedAction};
