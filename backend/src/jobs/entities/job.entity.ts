export class Job {
  id: number;
  title: string;
  company: string;
  logo?: string;
  location: string;
  categoryKey: string;
  categoryLabel?: string;
  type: string;
  salary: string;
  description?: string;
  applicants?: string;
  deadline?: string;
  isClosed?: boolean;
  createdAt: Date;
  updatedAt: Date;
}
