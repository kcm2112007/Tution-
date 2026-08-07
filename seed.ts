import { PrismaClient, AttendanceStatus, PaymentStatus, ExamType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const passwordHash = await bcrypt.hash("password123", 10);

  const teacher = await prisma.user.upsert({
    where: { email: "teacher@example.com" },
    update: {},
    create: {
      name: "Anita Sharma",
      email: "teacher@example.com",
      passwordHash,
      coachingName: "Sharma Coaching Classes",
      theme: "dark",
    },
  });

  const batchA = await prisma.batch.create({
    data: { name: "Batch A - Morning", subject: "Physics", classYear: "Class 10", teacherId: teacher.id },
  });
  const batchB = await prisma.batch.create({
    data: { name: "Batch B - Evening", subject: "Mathematics", classYear: "Class 12", teacherId: teacher.id },
  });

  const studentNames = [
    "Rahul Verma", "Priya Singh", "Aman Gupta", "Sneha Roy", "Karan Mehta",
    "Divya Nair", "Rohit Yadav", "Ananya Das", "Vikram Rao", "Ishita Bose",
  ];

  const students = [];
  for (let i = 0; i < studentNames.length; i++) {
    const s = await prisma.student.create({
      data: {
        studentCode: `STU${1000 + i}`,
        name: studentNames[i],
        guardianName: `Guardian of ${studentNames[i].split(" ")[0]}`,
        mobileNumber: `98765${(10000 + i).toString().slice(-5)}`,
        address: "West Bengal, India",
        studentClass: i % 2 === 0 ? "Class 10" : "Class 12",
        batchId: i % 2 === 0 ? batchA.id : batchB.id,
        monthlyFee: i % 2 === 0 ? 2500 : 3000,
        teacherId: teacher.id,
      },
    });
    students.push(s);
  }

  // Attendance for last 10 days
  for (const student of students) {
    for (let d = 0; d < 10; d++) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      date.setHours(0, 0, 0, 0);
      const roll = Math.random();
      await prisma.attendance.create({
        data: {
          studentId: student.id,
          batchId: student.batchId,
          date,
          status: roll > 0.15 ? AttendanceStatus.PRESENT : AttendanceStatus.ABSENT,
        },
      });
    }
  }

  // Payments - current month
  const monthLabel = new Date().toLocaleString("default", { month: "long", year: "numeric" });
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const paid = i % 3 !== 0;
    await prisma.payment.create({
      data: {
        studentId: student.id,
        amount: student.monthlyFee,
        status: paid ? PaymentStatus.PAID : PaymentStatus.PENDING,
        forMonth: monthLabel,
        paidOn: paid ? new Date() : null,
        dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 10),
        receiptNumber: paid ? `RCPT-${1000 + i}` : null,
      },
    });
  }

  // Expenses
  const expenseCategories = [
    { category: "Rent", amount: 12000 },
    { category: "Electricity", amount: 2200 },
    { category: "Internet", amount: 1200 },
    { category: "Stationery", amount: 800 },
    { category: "Marketing", amount: 1500 },
  ];
  for (const e of expenseCategories) {
    await prisma.expense.create({
      data: { teacherId: teacher.id, category: e.category, amount: e.amount, description: `${e.category} - monthly` },
    });
  }

  // Homework
  await prisma.homework.create({
    data: {
      teacherId: teacher.id,
      batchId: batchA.id,
      title: "Chapter 4: Laws of Motion - Problem Set",
      description: "Solve Q1-Q15 from the textbook.",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  });
  await prisma.homework.create({
    data: {
      teacherId: teacher.id,
      batchId: batchB.id,
      title: "Calculus Practice Sheet 3",
      description: "Integration by parts, 10 questions.",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    },
  });

  // Exam + results
  const exam = await prisma.exam.create({
    data: {
      teacherId: teacher.id,
      batchId: batchA.id,
      title: "Unit Test 1 - Physics",
      type: ExamType.UNIT_TEST,
      subject: "Physics",
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      startTime: "10:00",
      durationMinutes: 90,
      totalMarks: 50,
    },
  });

  const batchAStudents = students.filter((s) => s.batchId === batchA.id);
  for (const s of batchAStudents) {
    const marks = Math.floor(20 + Math.random() * 30);
    await prisma.result.create({
      data: {
        examId: exam.id,
        studentId: s.id,
        marksScored: marks,
        grade: marks >= 40 ? "A" : marks >= 30 ? "B" : "C",
      },
    });
  }

  console.log("Seed complete. Login with teacher@example.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
