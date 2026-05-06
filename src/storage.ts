import { StudentInfo, Grade, Activity, ScheduleDay } from './types';

const STORAGE_KEYS = {
  STUDENT: 'school_student_info',
  GRADES: 'school_grades',
  ACTIVITIES: 'school_activities',
  SCHEDULE: 'school_schedule'
};

export const storage = {
  getStudent: (): StudentInfo | null => {
    const data = localStorage.getItem(STORAGE_KEYS.STUDENT);
    return data ? JSON.parse(data) : null;
  },

  setStudent: (info: StudentInfo) => {
    localStorage.setItem(STORAGE_KEYS.STUDENT, JSON.stringify(info));
  },

  getGrades: (): Grade[] => {
    const data = localStorage.getItem(STORAGE_KEYS.GRADES);
    return data ? JSON.parse(data) : [];
  },

  setGrades: (grades: Grade[]) => {
    localStorage.setItem(STORAGE_KEYS.GRADES, JSON.stringify(grades));
  },

  getActivities: (): Activity[] => {
    const data = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    return data ? JSON.parse(data) : [];
  },

  setActivities: (activities: Activity[]) => {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
  },

  getSchedule: (): ScheduleDay[] => {
    const data = localStorage.getItem(STORAGE_KEYS.SCHEDULE);
    return data ? JSON.parse(data) : [];
  },

  setSchedule: (schedule: ScheduleDay[]) => {
    localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(schedule));
  },

  clearAll: () => {
    localStorage.clear();
  }
};
