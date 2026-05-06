
export type Subject = 
  | 'Matemática' 
  | 'Português' 
  | 'História' 
  | 'Geografia' 
  | 'Ciências' 
  | 'Inglês' 
  | 'Artes' 
  | 'Educação Física' 
  | 'Educação Digital' 
  | 'Religião';

export interface Grade {
  id: string;
  subject: Subject;
  value: number;
  label: string; // e.g. "Prova", "Trabalho"
  bimestre: 1 | 2 | 3 | 4;
  studentId: string;
}

export interface Activity {
  id: string;
  subject: Subject;
  description: string;
  date: string; // ISO string
  type: 'atividade' | 'lição_de_casa' | 'prova';
}

export interface ClassSession {
  id: string;
  subject: Subject;
  time: string;
  location?: string;
}

export interface ScheduleDay {
  day: string; // "Segunda", "Terça", etc.
  classes: ClassSession[];
}

export interface StudentInfo {
  name: string;
  grade: string;
  profilePicture?: string;
}
