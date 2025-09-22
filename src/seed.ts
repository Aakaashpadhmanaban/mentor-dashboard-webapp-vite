
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase'; // Adjust this path if your firebase config is elsewhere
import { 
    Student, 
    SubjectData, 
    ChapterProgress, 
    WorkItem, 
    Doubt, 
    AttendanceRecord, 
    Test 
} from './types'; // Adjust this path if your types are elsewhere

// --- 1. DEFINE SAMPLE DATA ---

// ==> STUDENT 1: Rohan Sharma (ID: '1')
const student1: Student = {
    id: '1',
    name: 'Rohan Sharma',
    grade: '10',
    board: 'CBSE',
    school: 'Delhi Public School',
    batch: 'A',
    timeSlot: '3:00–4:30',
    personalPhone: '9876543210',
    fatherPhone: '9876543211',
    isArchived: false,
    avatarUrl: 'https://i.pravatar.cc/150?u=a1',
};

const subjects1: { studentId: string, subjects: SubjectData[] } = {
    studentId: '1',
    subjects: [
        {
            subject: 'Mathematics',
            chapters: [ { no: '1', name: 'Real Numbers' }, { no: '2', name: 'Polynomials' } ]
        },
        {
            subject: 'Science',
            chapters: [ { no: '1', name: 'Chemical Reactions' }, { no: '2', name: 'Acids & Bases' } ]
        }
    ]
};

const chapterProgress1: ChapterProgress = {
    id: '1-Mathematics-1', // studentId-subject-chapterNo
    studentId: '1',
    subject: 'Mathematics',
    chapterNo: '1',
    chapterName: 'Real Numbers',
    entries: [
        { id: `e_${Date.now() - 5 * 86400000}`, date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0], type: 'start', note: 'Chapter started in class.' },
        { id: `e_${Date.now() - 2 * 86400000}`, date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0], type: 'milestone', note: 'Finished Exercise 1.1' },
    ]
};

const workItem1: WorkItem = {
    id: 'w_1',
    studentId: '1',
    title: 'Complete Real Numbers Exercise 1.2',
    subject: 'Mathematics',
    chapterNo: '1',
    chapterName: 'Real Numbers',
    description: 'Solve all questions from Exercise 1.2 in the NCERT textbook.',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0], // 3 days from now
    status: 'Assign',
    priority: 'High',
    dateCreated: new Date().toISOString().split('T')[0],
};

const doubt1: Doubt = {
    id: 'd_1',
    studentId: '1',
    subject: 'Science',
    chapterNo: '1',
    chapterName: 'Chemical Reactions',
    text: 'What is the difference between combination and decomposition reactions?',
    priority: 'Medium',
    origin: 'During Reading',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0], // 2 days ago
    status: 'Open',
};

const test1: Test = {
    id: 't_1',
    studentId: '1',
    subject: 'Mathematics',
    chapterNo: '1',
    chapterName: 'Real Numbers',
    testType: 'Class Test',
    testDate: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0], // 1 week ago
    status: 'Graded',
    totalMarks: 25,
    marksObtained: 22,
    notes: 'Good performance, but needs to work on presentation.'
};


// ==> STUDENT 2: Priya Patel (ID: '2')
const student2: Student = {
    id: '2',
    name: 'Priya Patel',
    grade: '9',
    board: 'ICSE',
    school: 'St. Xavier\'s',
    batch: 'B',
    timeSlot: '4:30–6:00',
    fatherPhone: '9876543212',
    isArchived: false,
    avatarUrl: 'https://i.pravatar.cc/150?u=b2',
};

const subjects2: { studentId: string, subjects: SubjectData[] } = {
    studentId: '2',
    subjects: [
      {
        subject: 'English',
        chapters: [
          { no: '1', name: 'The Merchant of Venice: Act I' },
          { no: '2', name: 'Tenses and Conditionals' }
        ]
      }
    ]
};

// ==> COMMON DATA
const yesterday = new Date(Date.now() - 86400000);
const yesterdayISO = yesterday.toISOString().split('T')[0];

const attendanceRecord: AttendanceRecord = {
    id: yesterdayISO,
    date: yesterdayISO,
    records: {
        '1': { status: 'Present' },
        '2': { status: 'Absent', note: 'Family function' }
    }
};


// --- 2. SEEDING FUNCTION ---

const seedDatabase = async () => {
    console.log("Starting Firestore database seeding...");

    try {
        const batch = writeBatch(db);

        // Seed Students
        console.log("Seeding students...");
        batch.set(doc(db, 'students', student1.id), student1);
        batch.set(doc(db, 'students', student2.id), student2);

        // Seed Subjects
        console.log("Seeding subjects...");
        batch.set(doc(db, 'subjects', subjects1.studentId), { subjects: subjects1.subjects });
        batch.set(doc(db, 'subjects', subjects2.studentId), { subjects: subjects2.subjects });

        // Seed Chapter Progress
        console.log("Seeding chapter progress...");
        batch.set(doc(db, 'chapterProgress', chapterProgress1.id), chapterProgress1);
        
        // Seed Work Items
        console.log("Seeding work items...");
        batch.set(doc(db, 'workItems', workItem1.id), workItem1);
        
        // Seed Doubts
        console.log("Seeding doubts...");
        batch.set(doc(db, 'doubts', doubt1.id), doubt1);

        // Seed Attendance
        console.log("Seeding attendance...");
        batch.set(doc(db, 'attendance', attendanceRecord.id), attendanceRecord);
        
        // Seed Tests
        console.log("Seeding tests...");
        batch.set(doc(db, 'tests', test1.id), test1);

        // Commit all writes at once
        await batch.commit();

        console.log("\n✅ Firestore database seeded successfully!");
        console.log("You can now start the application.");

    } catch (error) {
        console.error("❌ Error seeding database:", error);
    }
};

// --- 3. EXECUTE SCRIPT ---
seedDatabase();
