import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const initialJobs = [
  {
    title: 'Senior Cloud & DevOps Engineer',
    company: 'PT Google Indonesia',
    logo: '/assets/company-google.png',
    location: 'Jakarta Pusat',
    categoryKey: 'IT',
    categoryLabel: 'Cloud Infrastructure',
    type: 'Hybrid',
    salary: 'Rp 28 - 45 Juta',
    description: 'Bertanggung jawab atas otomatisasi CI/CD, manajemen cluster Kubernetes, dan monitoring infrastruktur cloud skala global.',
    applicants: '142 Pelamar',
    deadline: '15 Nov 2026',
    isClosed: false,
  },
  {
    title: 'Cloud Solutions Architect',
    company: 'PT Amazon Web Services Indonesia',
    logo: '/assets/company-amazon.png',
    location: 'Jakarta Selatan',
    categoryKey: 'Cloud',
    categoryLabel: 'Cloud Infrastructure',
    type: 'Full-time',
    salary: 'Rp 25 - 40 Juta',
    description: 'Merancang arsitektur sistem enterprise yang handal, aman, dan cost-effective di atas ekosistem AWS.',
    applicants: '98 Pelamar',
    deadline: '20 Nov 2026',
    isClosed: false,
  },
  {
    title: 'Senior UI/UX & Visual Designer',
    company: 'PT Adobe Systems Indonesia',
    logo: '/assets/company-adobe.png',
    location: 'Bandung, Jawa Barat',
    categoryKey: 'Design',
    categoryLabel: 'UI/UX Design',
    type: 'Remote',
    salary: 'Rp 18 - 26 Juta',
    description: 'Membuat user research, wireframe, design system Figma, dan prototipe interaktif untuk platform creative cloud.',
    applicants: '215 Pelamar',
    deadline: '10 Nov 2026',
    isClosed: false,
  },
  {
    title: 'Restaurant Operations & QA Lead',
    company: 'PT Sari Burger Indonesia',
    logo: '/assets/company-burgerking.png',
    location: 'Surabaya, Jawa Timur',
    categoryKey: 'Operations',
    categoryLabel: 'Operations & F&B',
    type: 'Full-time',
    salary: 'Rp 12 - 18 Juta',
    description: 'Mengawasi standard operational procedure (SOP), kontrol kualitas makanan, dan supply chain operasional restoran.',
    applicants: '320 Pelamar',
    deadline: '01 Okt 2026',
    isClosed: true,
  },
  {
    title: 'Industrial IoT Specialist',
    company: 'PT Astra International Tbk',
    logo: '/assets/png-clipart-daihatsu-sigra-astra-international-indonesia-car-car-text-logo-thumbnail.png',
    location: 'Semarang, Jawa Tengah',
    categoryKey: 'IT',
    categoryLabel: 'Software & IoT',
    type: 'Full-time',
    salary: 'Rp 20 - 32 Juta',
    description: 'Mengembangkan integrasi sensor telemetry, programmable logic controllers (PLC), dan dashboard analitik manufaktur.',
    applicants: '88 Pelamar',
    deadline: '25 Nov 2026',
    isClosed: false,
  },
];

async function main() {
  console.log('Seeding demo users, company, and jobs to PostgreSQL...');

  const demoPasswordHash = await bcrypt.hash('ayokerja123', 10);

  await prisma.user.upsert({
    where: { email: 'pelamar@ayokerja.id' },
    update: { username: 'daniramadh47' },
    create: {
      name: 'Luthfi Ramadhan',
      username: 'daniramadh47',
      email: 'pelamar@ayokerja.id',
      password: demoPasswordHash,
      role: Role.PELAMAR,
      phone: '0812-3456-7890',
    },
  });

  const hrUser = await prisma.user.upsert({
    where: { email: 'hr@google.co.id' },
    update: {},
    create: {
      name: 'HR PT Google Indonesia',
      email: 'hr@google.co.id',
      password: demoPasswordHash,
      role: Role.PERUSAHAAN,
      phone: '021-555-0100',
    },
  });

  const company = await prisma.company.upsert({
    where: { userId: hrUser.id },
    update: {},
    create: {
      userId: hrUser.id,
      name: 'PT Google Indonesia',
      industry: 'Teknologi Informasi & SaaS',
      location: 'Jakarta Selatan',
      website: 'https://careers.google.com',
      logo: '/assets/company-google.png',
      description: 'Perusahaan teknologi multinasional penyedia ekosistem Google Cloud dan AI.',
    },
  });

  const existingJobsCount = await prisma.job.count();
  if (existingJobsCount === 0) {
    for (const job of initialJobs) {
      await prisma.job.create({
        data: {
          ...job,
          companyId: job.company.includes('Google') ? company.id : null,
        },
      });
    }
    console.log('Seeding complete! Demo users, company, and 5 jobs added to database.');
  } else {
    console.log('Seeding complete! Demo users/company ensured; jobs already exist.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
