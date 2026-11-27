import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { INITIAL_STUDENTS, SUBJECT_LIST, verifyUsnGmailMatch } from '../src/data/studentsRoster.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding clean SDMIT identity roster & 5th Sem CSE classrooms (zero predefined marks/attendance)...');

  // Verify USN <-> Gmail integrity rule before seeding
  for (const st of INITIAL_STUDENTS) {
    if (!verifyUsnGmailMatch(st.usn, st.email)) {
      throw new Error(`USN/Gmail mismatch detected for ${st.usn} <-> ${st.email}`);
    }
  }

  // Clear all existing records cleanly
  await prisma.reminderNotification.deleteMany({});
  await prisma.academicMark.deleteMany({});
  await prisma.attendanceRecord.deleteMany({});
  await prisma.classroomComment.deleteMany({});
  await prisma.classroomMaterial.deleteMany({});
  await prisma.subjectClassroom.deleteMany({});
  await prisma.user.deleteMany({});

  const adminPassHash = await bcrypt.hash('admin2026', 10);
  const facultyPassHash = await bcrypt.hash('faculty2026', 10);
  // All students' Gmail login password is strictly 'sdmit.in'
  const studentPassHash = await bcrypt.hash('sdmit.in', 10);

  // 1. Admin & 4 CSE Faculty Users
  await prisma.user.create({
    data: {
      name: 'System Administrator',
      email: 'admin@college.edu',
      identifier: 'ADM-01',
      passwordHash: adminPassHash,
      role: 'ADMIN',
      department: 'CSE',
      phone: '',
      gmailAlertsEnabled: true
    }
  });

  const teacherOne = await prisma.user.create({
    data: {
      name: 'Faculty Member 01',
      email: 'faculty01@sdmit.in',
      identifier: 'FAC-CSE-101',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'CSE',
      phone: '',
      gmailAlertsEnabled: true
    }
  });

  const teacherTwo = await prisma.user.create({
    data: {
      name: 'Faculty Member 02',
      email: 'faculty02@sdmit.in',
      identifier: 'FAC-CSE-102',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'CSE',
      phone: '',
      gmailAlertsEnabled: true
    }
  });

  const teacherThree = await prisma.user.create({
    data: {
      name: 'Faculty Member 03',
      email: 'faculty03@sdmit.in',
      identifier: 'FAC-CSE-103',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'CSE',
      phone: '',
      gmailAlertsEnabled: true
    }
  });

  const teacherFour = await prisma.user.create({
    data: {
      name: 'Faculty Member 04',
      email: 'faculty04@sdmit.in',
      identifier: 'FAC-CSE-104',
      passwordHash: facultyPassHash,
      role: 'TEACHER',
      department: 'CSE',
      phone: '',
      gmailAlertsEnabled: true
    }
  });

  const teacherByEmail = {
    'faculty01@sdmit.in': teacherOne.id,
    'faculty02@sdmit.in': teacherTwo.id,
    'faculty03@sdmit.in': teacherThree.id,
    'faculty04@sdmit.in': teacherFour.id
  };

  // 2. All 52 Verified Students (4SU24CS001..053, skipping 004; clean empty attendance & marks)
  for (const st of INITIAL_STUDENTS) {
    await prisma.user.create({
      data: {
        name: st.name,
        email: st.email.toLowerCase(),
        identifier: st.usn.toUpperCase(),
        passwordHash: studentPassHash,
        role: 'STUDENT',
        department: 'CSE',
        semester: 5,
        section: st.section,
        phone: null,
        skills: '',
        achievements: '',
        activities: '[]',
        gmailAlertsEnabled: true
      }
    });
  }

  // 3. All 8 Empty VTU 5th Sem CSE Subject Classrooms (ready for real uploads, attendance, and marks)
  const classJoinCodes = {
    BCS501: 'SE-501',
    BCS502: 'CN-502',
    BCS503: 'TC-503',
    BAIL504: 'DV-504',
    BCS515B: 'AI-515',
    BIS586: 'MP-586',
    BRMK557: 'RM-557',
    BCS508: 'ES-508'
  };

  for (const sub of SUBJECT_LIST) {
    await prisma.subjectClassroom.create({
      data: {
        code: sub.code,
        name: sub.name,
        credits: sub.credits,
        semester: sub.semester,
        department: sub.department,
        classCode: classJoinCodes[sub.code] || sub.code,
        teacherId: teacherByEmail[sub.facultyEmail] || teacherOne.id
      }
    });
  }

  console.log('✅ Clean seeding completed!');
  console.log(`   Students Seeded: ${INITIAL_STUDENTS.length} (4SU24CS001..053, password: sdmit.in)`);
  console.log(`   Classrooms Seeded: ${SUBJECT_LIST.length} CSE Subjects (BCS501–BCS508)`);
  console.log('   Predefined Attendance Records: 0');
  console.log('   Predefined Academic Mark Rows: 0');
  console.log('   Predefined Materials / Reminders: 0');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
