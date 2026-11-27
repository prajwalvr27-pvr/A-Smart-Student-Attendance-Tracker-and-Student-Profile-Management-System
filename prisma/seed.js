import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing records in cascade order
  await prisma.reminderNotification.deleteMany({});
  await prisma.academicMark.deleteMany({});
  await prisma.attendanceRecord.deleteMany({});
  await prisma.classroomComment.deleteMany({});
  await prisma.classroomMaterial.deleteMany({});
  await prisma.subjectClassroom.deleteMany({});
  await prisma.user.deleteMany({});

  const adminPassHash = await bcrypt.hash('admin2026', 10);
  const facultyPassHash = await bcrypt.hash('faculty2026', 10);
  const studentPassHash = await bcrypt.hash('student2026', 10);

  // 1. Create Users
  const adminUser = await prisma.user.create({
    data: {
      name: 'System Administrator (Dean Academic Affairs)',
      email: 'admin@college.edu',
      identifier: 'ADM-01',
      passwordHash: adminPassHash,
      role: 'ADMIN',
      department: 'ISE',
      phone: '+91 98450 11223',
      gmailAlertsEnabled: true
    }
  });

  const teacherSunita = await prisma.user.create({
    data: {
      name: 'Faculty Member 01',
      email: 'faculty01@college.edu',
      identifier: 'FAC-ISE-101',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'ISE',
      phone: '+91 98451 22334',
      skills: 'Software Engineering, System Architecture, Object-Oriented Design',
      achievements: 'HOD ISE, Best Teacher Award, IEEE Papers',
      gmailAlertsEnabled: true
    }
  });

  const teacherRajesh = await prisma.user.create({
    data: {
      name: 'Faculty Member 02',
      email: 'faculty02@college.edu',
      identifier: 'FAC-ISE-102',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'ISE',
      phone: '+91 97412 55667',
      skills: 'Computer Networks, Cryptography, Network Protocols',
      achievements: 'Associate Professor, ACM Faculty Sponsor',
      gmailAlertsEnabled: true
    }
  });

  const studentAditya = await prisma.user.create({
    data: {
      name: 'Student 01',
      email: 'student01@college.edu',
      identifier: '1MS21IS001',
      passwordHash: studentPassHash,
      role: 'STUDENT',
      department: 'ISE',
      semester: 5,
      section: 'A',
      phone: '+91 98765 43210',
      skills: 'Software Architecture, Java, Python, React.js, PostgreSQL, Docker',
      achievements: "1st Place - National Hackathon, Technical Paper Candidate, Dean's Honor List",
      gmailAlertsEnabled: true
    }
  });

  const studentPooja = await prisma.user.create({
    data: {
      name: 'Student 02',
      email: 'student02@college.edu',
      identifier: '1MS21IS002',
      passwordHash: studentPassHash,
      role: 'STUDENT',
      department: 'ISE',
      semester: 5,
      section: 'A',
      phone: '+91 97890 12345',
      skills: 'C++, Java, HTML/CSS, MySQL',
      achievements: 'College Sports Champion, Cultural Fest Lead',
      gmailAlertsEnabled: true
    }
  });

  const studentKavya = await prisma.user.create({
    data: {
      name: 'Student 03',
      email: 'student03@college.edu',
      identifier: '1MS21IS003',
      passwordHash: studentPassHash,
      role: 'STUDENT',
      department: 'ISE',
      semester: 5,
      section: 'A',
      phone: '+91 96543 88990',
      skills: 'PyTorch, Data Science, Tableau, R, NLP',
      achievements: 'Data Science Competition Finalist, STEM Scholar',
      gmailAlertsEnabled: true
    }
  });

  const studentSneha = await prisma.user.create({
    data: {
      name: 'Student 04',
      email: 'student04@college.edu',
      identifier: '1MS21IS004',
      passwordHash: studentPassHash,
      role: 'STUDENT',
      department: 'ISE',
      semester: 5,
      section: 'B',
      phone: '+91 93456 78901',
      skills: 'Golang, Kubernetes, Microservices, GraphQL, AWS',
      achievements: 'Open Source Mentee, Student Chapter Chair',
      gmailAlertsEnabled: true
    }
  });

  // 2. Create Subject Classrooms
  const classWeb = await prisma.subjectClassroom.create({
    data: {
      code: '21IS51',
      name: 'Software Engineering & Architecture',
      credits: 4,
      semester: 5,
      department: 'ISE',
      classCode: 'IS-51S',
      teacherId: teacherSunita.id
    }
  });

  const classML = await prisma.subjectClassroom.create({
    data: {
      code: '21IS52',
      name: 'Computer Networks & Protocols',
      credits: 4,
      semester: 5,
      department: 'ISE',
      classCode: 'CN-52P',
      teacherId: teacherRajesh.id
    }
  });

  const classCloud = await prisma.subjectClassroom.create({
    data: {
      code: '21IS53',
      name: 'Database Management Systems',
      credits: 4,
      semester: 5,
      department: 'ISE',
      classCode: 'DB-53M',
      teacherId: teacherSunita.id
    }
  });

  const classSecurity = await prisma.subjectClassroom.create({
    data: {
      code: '21IS54',
      name: 'Information Security & Cryptography',
      credits: 3,
      semester: 5,
      department: 'ISE',
      classCode: 'SC-54C',
      teacherId: teacherRajesh.id
    }
  });

  const classLab = await prisma.subjectClassroom.create({
    data: {
      code: '21ISL56',
      name: 'DBMS & Networks Laboratory',
      credits: 2,
      semester: 5,
      department: 'ISE',
      classCode: 'LB-56L',
      teacherId: teacherSunita.id
    }
  });

  // 3. Create Classroom Materials (Modules 1 to 5) for 21IS51
  const note1 = await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Module 1: Modern React 19, Hooks Architecture & Tailwind CSS',
      description: 'Comprehensive study notes on component lifecycle, useEffect dependency arrays, custom hooks, and glassmorphic styling.',
      moduleNumber: 1,
      type: 'NOTE',
      fileUrl: '/uploads/Module_1_React_Hooks_Architecture.pdf',
      fileName: 'Module_1_React_Hooks_Architecture.pdf',
      aiSummary: '• Covers React fiber reconciliation and virtual DOM tree updates.\n• Deep dive into useState, useEffect, useMemo, and useCallback optimization patterns.\n• Custom hooks for decoupled business logic and reactive state subscriptions.',
      uploadedById: teacherSunita.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Module 2: Node.js Express RESTful APIs, JWT & Middleware Chains',
      description: 'Detailed backend architecture guide covering async request handling, route partitioning, and Bearer token security.',
      moduleNumber: 2,
      type: 'NOTE',
      fileUrl: '/uploads/Module_2_Express_JWT_Architecture.pdf',
      fileName: 'Module_2_Express_JWT_Architecture.pdf',
      aiSummary: '• Explains Express application routing pipelines and error-handling middleware patterns.\n• JWT cryptographic signing with HMAC-SHA256 and expiration refresh flows.\n• Prisma ORM query construction, relation filtering, and pagination.',
      uploadedById: teacherSunita.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Assignment 2: Full-Stack Attendance & Profile Microservice',
      description: 'Implement a reactive dashboard component with real-time percentage indicators and JWT-protected REST endpoints.',
      moduleNumber: 2,
      type: 'ASSIGNMENT',
      dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), // 4 days from now
      aiSummary: 'Deliverable requires full CRUD REST controller with role validation for Student and Faculty access tiers.',
      uploadedById: teacherSunita.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Module 3: PostgreSQL & SQLite Schemas with Prisma ORM',
      description: 'Relational database normalization, indexing strategies, foreign key constraints, and seed scripts.',
      moduleNumber: 3,
      type: 'NOTE',
      fileUrl: '/uploads/Module_3_Prisma_Relational_Schemas.pdf',
      fileName: 'Module_3_Prisma_Relational_Schemas.pdf',
      aiSummary: '• Comparative analysis of SQLite zero-config deployment vs production PostgreSQL connection pooling.\n• Migration generation and schema push without data loss.\n• One-to-many and many-to-many model mappings.',
      uploadedById: teacherSunita.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Module 4: Continuous Deployment, Docker Containers & Cloud Hosting',
      description: 'Docker multi-stage builds for Vite applications, Express production bundling, and Nginx reverse proxying.',
      moduleNumber: 4,
      type: 'NOTE',
      fileUrl: '/uploads/Module_4_Docker_Cloud_DevOps.pdf',
      fileName: 'Module_4_Docker_Cloud_DevOps.pdf',
      aiSummary: '• Containerization workflow for separating client and server process environments.\n• Environment variable injection and non-root execution safety.',
      uploadedById: teacherSunita.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classWeb.id,
      title: 'Module 5: VTU Comprehensive Question Bank & CIE 2 Revision',
      description: 'Curated 100-mark sample questions with complete architectural diagrams and code snippets.',
      moduleNumber: 5,
      type: 'QUESTION_BANK',
      fileUrl: '/uploads/Module_5_FullStack_QuestionBank.pdf',
      fileName: 'Module_5_FullStack_QuestionBank.pdf',
      aiSummary: '• Solved questions for 21IS51 covering full syllabus modules.\n• Step-by-step solutions for 10-mark architectural questions.',
      uploadedById: teacherSunita.id
    }
  });

  // Machine Learning Materials
  await prisma.classroomMaterial.create({
    data: {
      classroomId: classML.id,
      title: 'Module 1: Supervised Learning, Cost Functions & Gradient Descent',
      description: 'Mathematical foundations of linear regression, multivariate optimization, and learning rate tuning.',
      moduleNumber: 1,
      type: 'NOTE',
      fileUrl: '/uploads/Module_1_ML_Gradient_Descent.pdf',
      fileName: 'Module_1_ML_Gradient_Descent.pdf',
      aiSummary: '• Mathematical derivation of batch, stochastic, and mini-batch gradient descent.\n• Feature scaling and normalization best practices.\n• Convex loss functions and local minimum avoidance.',
      uploadedById: teacherRajesh.id
    }
  });

  await prisma.classroomMaterial.create({
    data: {
      classroomId: classML.id,
      title: 'Module 2: Neural Networks & Backpropagation Calculations',
      description: 'Feedforward architectures, activation functions (ReLU, Sigmoid, GELU), and matrix calculus derivations.',
      moduleNumber: 2,
      type: 'NOTE',
      fileUrl: '/uploads/Module_2_Backpropagation_Derivations.pdf',
      fileName: 'Module_2_Backpropagation_Derivations.pdf',
      aiSummary: '• Chain rule decomposition for multi-layer perceptron weight gradients.\n• Vanishing and exploding gradient mitigation using He/Xavier initialization.',
      uploadedById: teacherRajesh.id
    }
  });

  // 4. Create Comments
  await prisma.classroomComment.create({
    data: {
      materialId: note1.id,
      authorId: studentAditya.id,
      content: 'Thank you Ma\'am! The explanation of useEffect cleanup functions cleared up my memory leak question.'
    }
  });

  await prisma.classroomComment.create({
    data: {
      materialId: note1.id,
      authorId: teacherSunita.id,
      content: 'Glad to hear that Aditya. Be sure to check the custom hook exercise on page 14 before tomorrow\'s lab.'
    }
  });

  // 5. Seed Attendance Records
  const classrooms = [classWeb, classML, classCloud, classSecurity, classLab];
  const dates = [
    '2026-11-01', '2026-11-03', '2026-11-05', '2026-11-08', '2026-11-10',
    '2026-11-12', '2026-11-15', '2026-11-17', '2026-11-19', '2026-11-21'
  ];

  for (const cr of classrooms) {
    for (let i = 0; i < dates.length; i++) {
      const d = dates[i];
      // Aditya attended 9 out of 10
      await prisma.attendanceRecord.create({
        data: {
          studentId: studentAditya.id,
          classroomId: cr.id,
          date: d,
          status: i === 4 ? 'ABSENT' : 'PRESENT',
          markedById: teacherSunita.id
        }
      });

      // Pooja attended only 6 out of 10 (Shortage!)
      await prisma.attendanceRecord.create({
        data: {
          studentId: studentPooja.id,
          classroomId: cr.id,
          date: d,
          status: (i === 1 || i === 3 || i === 6 || i === 8) ? 'ABSENT' : 'PRESENT',
          markedById: teacherSunita.id
        }
      });

      // Kavya attended 8 out of 10 (Warning 80%)
      await prisma.attendanceRecord.create({
        data: {
          studentId: studentKavya.id,
          classroomId: cr.id,
          date: d,
          status: (i === 2 || i === 7) ? 'ABSENT' : 'PRESENT',
          markedById: teacherSunita.id
        }
      });

      // Sneha attended 10 out of 10
      await prisma.attendanceRecord.create({
        data: {
          studentId: studentSneha.id,
          classroomId: cr.id,
          date: d,
          status: 'PRESENT',
          markedById: teacherSunita.id
        }
      });
    }
  }

  // 6. Seed Academic Marks
  const adityaMarks = [
    { classroom: classWeb, cie1: 46, cie2: 48, cie3: 47, assignment: 19, see: 88, grade: 'O', gp: 10, total: 91 },
    { classroom: classML, cie1: 44, cie2: 45, cie3: 46, assignment: 18, see: 84, grade: 'A+', gp: 9, total: 87 },
    { classroom: classCloud, cie1: 42, cie2: 45, cie3: 44, assignment: 18, see: 82, grade: 'A+', gp: 9, total: 85 },
    { classroom: classSecurity, cie1: 40, cie2: 42, cie3: 41, assignment: 17, see: 78, grade: 'A+', gp: 9, total: 81 },
    { classroom: classLab, cie1: 48, cie2: 49, cie3: 50, assignment: 20, see: 95, grade: 'O', gp: 10, total: 96 }
  ];

  for (const item of adityaMarks) {
    const internal = Math.round(((item.cie1 + item.cie2) / 2) * 0.6 + item.assignment);
    await prisma.academicMark.create({
      data: {
        studentId: studentAditya.id,
        classroomId: item.classroom.id,
        cie1: item.cie1,
        cie2: item.cie2,
        cie3: item.cie3,
        assignmentMarks: item.assignment,
        internalTotal: internal,
        seeMarks: item.see,
        totalMarks: item.total,
        grade: item.grade,
        gradePoint: item.gp,
        semester: 5
      }
    });
  }

  const poojaMarks = [
    { classroom: classWeb, cie1: 32, cie2: 30, cie3: 31, assignment: 14, see: 60, grade: 'B+', gp: 7, total: 64 },
    { classroom: classML, cie1: 28, cie2: 31, cie3: 29, assignment: 13, see: 58, grade: 'B+', gp: 7, total: 60 },
    { classroom: classCloud, cie1: 30, cie2: 29, cie3: 31, assignment: 14, see: 62, grade: 'B+', gp: 7, total: 63 },
    { classroom: classSecurity, cie1: 25, cie2: 28, cie3: 26, assignment: 12, see: 54, grade: 'B', gp: 6, total: 56 },
    { classroom: classLab, cie1: 38, cie2: 40, cie3: 39, assignment: 16, see: 74, grade: 'A', gp: 8, total: 76 }
  ];

  for (const item of poojaMarks) {
    const internal = Math.round(((item.cie1 + item.cie2) / 2) * 0.6 + item.assignment);
    await prisma.academicMark.create({
      data: {
        studentId: studentPooja.id,
        classroomId: item.classroom.id,
        cie1: item.cie1,
        cie2: item.cie2,
        cie3: item.cie3,
        assignmentMarks: item.assignment,
        internalTotal: internal,
        seeMarks: item.see,
        totalMarks: item.total,
        grade: item.grade,
        gradePoint: item.gp,
        semester: 5
      }
    });
  }

  // 7. Seed Dual-Channel Reminder Notifications (Classroom Stream + Gmail)
  await prisma.reminderNotification.create({
    data: {
      recipientId: studentAditya.id,
      classroomId: classWeb.id,
      title: 'Module 1 Study Notes & Question Bank Uploaded',
      message: 'Dr. Sunita Murthy uploaded complete Module 1 notes with AI summaries and reference solutions.',
      category: 'NOTE_UPLOAD',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED',
      isRead: false
    }
  });

  await prisma.reminderNotification.create({
    data: {
      recipientId: studentPooja.id,
      classroomId: classWeb.id,
      title: 'URGENT: Critical Attendance Shortage (<75%) Warning',
      message: 'Your overall attendance is currently 68.8% in Software Engineering & Architecture. As per VTU regulations, you need to attend next 7 classes to regain examination clearance.',
      category: 'ATTENDANCE_ALERT',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED',
      isRead: false
    }
  });

  await prisma.reminderNotification.create({
    data: {
      recipientId: studentAditya.id,
      classroomId: classWeb.id,
      title: 'Assignment 2 Submission Reminder (Due in 4 Days)',
      message: 'Ensure your Software Engineering architectural diagram repository is linked before Friday 11:59 PM.',
      category: 'ASSIGNMENT_DUE',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED',
      isRead: true
    }
  });

  await prisma.reminderNotification.create({
    data: {
      recipientId: null, // Broadcast
      classroomId: classWeb.id,
      title: 'CIE 2 Examination Schedule Announced',
      message: 'Continuous Internal Evaluation (CIE 2) for 5th Semester commences next Monday. Syllabus: Modules 2 & 3.',
      category: 'EXAM_REMINDER',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED',
      isRead: false
    }
  });

  console.log('✅ Seeding completed successfully!');
  console.log('   Users: Admin (admin@college.edu), Faculty (sunita.m@college.edu), Students (aditya.sharma@student.edu, pooja.h@student.edu)');
  console.log('   Classrooms: 5 Courses created with join codes');
  console.log('   Materials: Modules 1-5 notes, assignments, comments created');
  console.log('   Attendance & Marks: Full historical records seeded');
  console.log('   Reminders: Dual-channel Gmail + In-App notifications ready');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
