
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Student, SubjectData, ChapterProgress, WorkItem, Doubt, AttendanceRecord, Test } from './types';
import StudentCard from './components/StudentCard';
import StudentDrawer from './components/StudentDrawer';
import StudentForm from './components/StudentForm';
import FilterBar from './components/FilterBar';
import SubjectManagerPage from './components/SubjectManagerPage';
import SyllabusProgressPage from './components/SyllabusProgressPage';
import WorkPoolPage from './components/WorkPoolPage';
import DoubtBoxPage from './components/DoubtBoxPage';
import AttendancePage from './components/AttendancePage';
import TestTrackerPage from './components/TestTrackerPage';
import Sidebar from './components/layout/Sidebar';
import ConnectionStatusIndicator from './components/ConnectionStatusIndicator';
import OfflineModeBanner from './components/OfflineModeBanner';
import { updateDoubtStatusFromWorkItems } from './utils/workPoolService';
import { db } from './firebase';
import { collection, doc, setDoc, deleteDoc, writeBatch, getDocs, query, where, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { executeChunkedWrites, WriteOperation } from './utils/firestoreUtils';


type Page = 'students' | 'subjects' | 'syllabus' | 'work-pool' | 'doubts' | 'attendance' | 'tests';

const upsert = <T extends { id: string }>(array: T[], item: T): T[] => {
    const i = array.findIndex(_item => _item.id === item.id);
    if (i > -1) {
        const newArray = [...array];
        newArray[i] = item;
        return newArray;
    } else {
        return [...array, item];
    }
};

const App: React.FC = () => {
    const [students, setStudents] = useState<Student[]>([]);
    const [allStudentSubjects, setAllStudentSubjects] = useState<{ [key: string]: { studentId: string; subjects: SubjectData[] } }>({});
    const [chapterProgress, setChapterProgress] = useState<ChapterProgress[]>([]);
    const [workItems, setWorkItems] = useState<WorkItem[]>([]);
    const [doubts, setDoubts] = useState<Doubt[]>([]);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [tests, setTests] = useState<Test[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const [darkMode, setDarkMode] = useState<boolean>(false);
    const [editingStudent, setEditingStudent] = useState<Partial<Student> | null>(null);
    const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
    const [showArchived, setShowArchived] = useState<boolean>(false);
    const [filters, setFilters] = useState({ board: '', grade: '', batch: '' });
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState<Page>('students');
    const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
    const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

    // Set up real-time listeners for all collections
    useEffect(() => {
        setIsLoading(true);
        const unsubscribeFunctions: Unsubscribe[] = [];

        // Listen to students collection
        const unsubscribeStudents = onSnapshot(
            collection(db, "students"),
            (snapshot) => {
                const studentsData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Student));
                setStudents(studentsData);
                setIsLoading(false);
            },
            (error) => {
                console.error("Error listening to students:", error);
                setIsLoading(false);
            }
        );
        unsubscribeFunctions.push(unsubscribeStudents);

        // Listen to subjects collection
        const unsubscribeSubjects = onSnapshot(
            collection(db, "subjects"),
            (snapshot) => {
                const subjectsData = snapshot.docs.reduce((acc, d) => {
                    acc[d.id] = { studentId: d.id, subjects: d.data().subjects };
                    return acc;
                }, {} as { [key: string]: { studentId: string; subjects: SubjectData[] } });
                setAllStudentSubjects(subjectsData);
            },
            (error) => console.error("Error listening to subjects:", error)
        );
        unsubscribeFunctions.push(unsubscribeSubjects);

        // Listen to chapter progress collection
        const unsubscribeChapterProgress = onSnapshot(
            collection(db, "chapterProgress"),
            (snapshot) => {
                const chapterProgressData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as ChapterProgress));
                setChapterProgress(chapterProgressData);
            },
            (error) => console.error("Error listening to chapter progress:", error)
        );
        unsubscribeFunctions.push(unsubscribeChapterProgress);

        // Listen to work items collection
        const unsubscribeWorkItems = onSnapshot(
            collection(db, "workItems"),
            (snapshot) => {
                const workItemsData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as WorkItem));
                setWorkItems(workItemsData);
            },
            (error) => console.error("Error listening to work items:", error)
        );
        unsubscribeFunctions.push(unsubscribeWorkItems);

        // Listen to doubts collection
        const unsubscribeDoubts = onSnapshot(
            collection(db, "doubts"),
            (snapshot) => {
                const doubtsData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Doubt));
                setDoubts(doubtsData);
            },
            (error) => console.error("Error listening to doubts:", error)
        );
        unsubscribeFunctions.push(unsubscribeDoubts);

        // Listen to attendance collection
        const unsubscribeAttendance = onSnapshot(
            collection(db, "attendance"),
            (snapshot) => {
                const attendanceData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as AttendanceRecord));
                setAttendance(attendanceData);
            },
            (error) => console.error("Error listening to attendance:", error)
        );
        unsubscribeFunctions.push(unsubscribeAttendance);

        // Listen to tests collection
        const unsubscribeTests = onSnapshot(
            collection(db, "tests"),
            (snapshot) => {
                const testsData = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Test));
                setTests(testsData);
            },
            (error) => console.error("Error listening to tests:", error)
        );
        unsubscribeFunctions.push(unsubscribeTests);

        // Cleanup function to unsubscribe from all listeners
        return () => {
            unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
        };
    }, []);


    useEffect(() => {
        // Automatically update doubt status if a linked work item is completed
        if (doubts.length === 0 || workItems.length === 0) return;

        const updates: Doubt[] = [];
        doubts.forEach(doubt => {
            const updatedDoubt = updateDoubtStatusFromWorkItems(doubt, workItems);
            if (updatedDoubt.status !== doubt.status) {
                updates.push(updatedDoubt);
            }
        });

        if (updates.length > 0) {
            const batch = writeBatch(db);
            updates.forEach(doubt => {
                const doubtRef = doc(db, "doubts", doubt.id);
                batch.set(doubtRef, doubt, { merge: true });
            });
            batch.commit()
                .then(() => {
                    setDoubts(prev => {
                        const updatesMap = new Map(updates.map(u => [u.id, u]));
                        return prev.map(d => updatesMap.get(d.id) || d);
                    });
                })
                .catch(error => console.error("Error updating doubt statuses in Firestore:", error));
        }
    }, [workItems, doubts]);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);


    const clearFilters = useCallback(() => {
        setFilters({ board: '', grade: '', batch: '' });
        setSearchQuery('');
    }, []);

    const handleSaveStudent = useCallback(async (studentData: Student) => {
        const isNewStudent = !students.some(s => s.id === studentData.id);
        setIsLoading(true);
        try {
            await setDoc(doc(db, "students", studentData.id), studentData);
            setEditingStudent(null);
            setViewingStudent(studentData);
            if (isNewStudent) {
                clearFilters();
            }
            // Real-time listener will automatically update the students state
        } catch (error) {
            console.error("Error saving student:", error);
            alert("Failed to save student. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }, [students, clearFilters]);
    
    const handleSaveSubjects = useCallback(async (studentId: string, subjects: SubjectData[]) => {
        try {
            await setDoc(doc(db, "subjects", studentId), { subjects });
            // Real-time listener will automatically update the subjects state
        } catch (error) {
            console.error("Error saving subjects:", error);
            alert("Failed to save subjects. Please try again.");
        }
    }, []);

    const handleSaveChapterProgress = useCallback(async (progress: ChapterProgress) => {
        const batch = writeBatch(db);
        const oldProgress = chapterProgress.find(p => p.id === progress.id);
        const oldEntries = oldProgress?.entries ?? [];
        const oldEntryIds = new Set(oldEntries.map(e => e.id));
        const newEntries = progress.entries;
        const newEntryIds = new Set(newEntries.map(e => e.id));

        let newWorkItem: WorkItem | null = null;
        let workItemIdToDelete: string | null = null;
    
        const addedEntries = newEntries.filter(e => !oldEntryIds.has(e.id));
        const newStartEntry = addedEntries.find(e => e.type === 'start');
    
        if (newStartEntry) {
            const workAlreadyExists = workItems.some(item => 
                item.source === 'syllabus' && item.studentId === progress.studentId &&
                item.subject === progress.subject && item.chapterNo === progress.chapterNo
            );
    
            if (!workAlreadyExists) {
                const dueDate = new Date(newStartEntry.date);
                dueDate.setDate(dueDate.getDate() + 7);
                newWorkItem = {
                    id: `w_${Date.now()}`, studentId: progress.studentId, title: `Start reading & note making for ${progress.chapterName}`,
                    subject: progress.subject, chapterNo: progress.chapterNo, chapterName: progress.chapterName, topic: '',
                    description: 'Begin reading and making notes as the chapter has started in school.', dueDate: dueDate.toISOString().split('T')[0],
                    status: 'Assign', priority: 'Low', links: [], files: [], mentorNote: '',
                    dateCreated: new Date().toISOString().split('T')[0], source: 'syllabus',
                };
                batch.set(doc(db, "workItems", newWorkItem.id), newWorkItem);
            }
        }
    
        const removedEntries = oldEntries.filter(e => !newEntryIds.has(e.id));
        const removedStartEntry = removedEntries.find(e => e.type === 'start');
        
        if (removedStartEntry) {
            const itemToDelete = workItems.find(item => 
                item.source === 'syllabus' && item.studentId === progress.studentId &&
                item.subject === progress.subject && item.chapterNo === progress.chapterNo
            );
            if (itemToDelete) {
                workItemIdToDelete = itemToDelete.id;
                batch.delete(doc(db, "workItems", itemToDelete.id));
            }
        }

        const isDeletingProgress = progress.entries.length === 0;
        if (isDeletingProgress) {
            if (oldProgress) batch.delete(doc(db, "chapterProgress", progress.id));
        } else {
            batch.set(doc(db, "chapterProgress", progress.id), progress);
        }

        try {
            await batch.commit();
            // Local state updates
            if (newWorkItem) setWorkItems(prev => [...prev, newWorkItem!]);
            if (workItemIdToDelete) setWorkItems(prev => prev.filter(w => w.id !== workItemIdToDelete));

            if(isDeletingProgress) {
                setChapterProgress(prev => prev.filter(p => p.id !== progress.id));
            } else {
                setChapterProgress(prev => upsert(prev, progress));
            }
        } catch (error) {
            console.error("Error saving chapter progress:", error);
        }
    }, [chapterProgress, workItems]);

    const handleSaveWorkItem = useCallback(async (workItem: WorkItem) => {
        try {
            await setDoc(doc(db, "workItems", workItem.id), workItem, { merge: true });
            setWorkItems(prev => upsert(prev, workItem));
        } catch (error) {
            console.error("Error saving work item:", error);
        }
    }, []);

    const handleDeleteWorkItem = useCallback(async (workItemId: string) => {
        try {
            await deleteDoc(doc(db, "workItems", workItemId));
            setWorkItems(prev => prev.filter(item => item.id !== workItemId));
        } catch (error) {
            console.error("Error deleting work item:", error);
        }
    }, []);

    const handleSaveDoubt = useCallback(async (doubt: Doubt) => {
        try {
            await setDoc(doc(db, "doubts", doubt.id), doubt, { merge: true });
            setDoubts(prev => upsert(prev, doubt));
        } catch (error) {
            console.error("Error saving doubt:", error);
        }
    }, []);

    const handleDeleteDoubt = useCallback(async (doubtId: string) => {
        const batch = writeBatch(db);
        const linkedWorkItem = workItems.find(item => item.linkedDoubtId === doubtId && item.source === 'doubt');
        
        batch.delete(doc(db, "doubts", doubtId));
        if (linkedWorkItem) {
            batch.delete(doc(db, "workItems", linkedWorkItem.id));
        }
        
        try {
            await batch.commit();
            setDoubts(prev => prev.filter(d => d.id !== doubtId));
            if(linkedWorkItem) {
                setWorkItems(prev => prev.filter(w => w.id !== linkedWorkItem.id));
            }
        } catch (error) {
            console.error("Error deleting doubt:", error);
        }
    }, [workItems]);

    const handleResolveDoubt = useCallback(async (doubt: Doubt) => {
        const linkedWorkItem = workItems.find(item => item.linkedDoubtId === doubt.id && item.source === 'doubt');
        const updatedDoubt = { ...doubt, status: 'Resolved' as const, resolvedAt: new Date().toISOString().split('T')[0] };
        
        try {
            const batch = writeBatch(db);
            const doubtRef = doc(db, "doubts", doubt.id);
            batch.set(doubtRef, updatedDoubt, { merge: true });

            if (linkedWorkItem && linkedWorkItem.status !== 'Completed') {
                const workItemRef = doc(db, "workItems", linkedWorkItem.id);
                batch.update(workItemRef, { status: 'Completed' });
            }
            await batch.commit();
            setDoubts(prev => upsert(prev, updatedDoubt));
            if(linkedWorkItem && linkedWorkItem.status !== 'Completed') {
                const updatedWorkItem = {...linkedWorkItem, status: 'Completed' as const};
                setWorkItems(prev => upsert(prev, updatedWorkItem));
            }
        } catch (error) {
            console.error("Error resolving doubt:", error);
        }
    }, [workItems]);
    
    const handleConvertToTask = useCallback(async (doubt: Doubt) => {
        const alreadyExists = workItems.some(item => item.linkedDoubtId === doubt.id);
        if (alreadyExists) {
            alert("This doubt has already been converted to a work task.");
            return;
        }
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 3);
        const newWorkItem: WorkItem = {
            id: `w_${Date.now()}`, studentId: doubt.studentId, title: `Resolve Doubt: ${doubt.chapterName || doubt.subject}`,
            subject: doubt.subject, chapterNo: doubt.chapterNo || '', chapterName: doubt.chapterName || '',
            description: doubt.text, dueDate: dueDate.toISOString().split('T')[0], status: 'Assign',
            priority: doubt.priority, dateCreated: new Date().toISOString().split('T')[0],
            linkedDoubtId: doubt.id, source: 'doubt',
        };
        const updatedDoubt = { ...doubt, status: 'Tasked' as const };

        try {
            const batch = writeBatch(db);
            const workItemRef = doc(db, "workItems", newWorkItem.id);
            batch.set(workItemRef, newWorkItem);
            const doubtRef = doc(db, "doubts", doubt.id);
            batch.update(doubtRef, { status: 'Tasked' });
            await batch.commit();
            setWorkItems(prev => [...prev, newWorkItem]);
            setDoubts(prev => upsert(prev, updatedDoubt));
        } catch (error) {
            console.error("Error converting doubt to task:", error);
        }
    }, [workItems]);

    const handleSaveAttendance = useCallback(async (attendanceRecord: AttendanceRecord) => {
        try {
            await setDoc(doc(db, "attendance", attendanceRecord.id), attendanceRecord, { merge: true });
            setAttendance(prev => upsert(prev, attendanceRecord));
        } catch (error) {
            console.error("Error saving attendance:", error);
        }
    }, []);

    const handleSaveTest = useCallback(async (test: Test) => {
        try {
            await setDoc(doc(db, "tests", test.id), test, { merge: true });
            setTests(prev => upsert(prev, test));
        } catch (error) {
            console.error("Error saving test:", error);
        }
    }, []);
    
    const handleDeleteTest = useCallback(async (testId: string) => {
        try {
            await deleteDoc(doc(db, "tests", testId));
            setTests(prev => prev.filter(t => t.id !== testId));
        } catch (error) {
            console.error("Error deleting test:", error);
        }
    }, []);

    const handleArchive = useCallback(async (id: string) => {
        const student = students.find(s => s.id === id);
        if (!student) return;
        const updatedStudent = { ...student, isArchived: !student.isArchived };
        try {
            await setDoc(doc(db, "students", id), updatedStudent);
            setStudents(prev => upsert(prev, updatedStudent));
            setViewingStudent(null);
        } catch (error) {
            console.error("Error archiving student:", error);
        }
    }, [students]);

    const handleDelete = useCallback(async (id: string) => {
        if (!window.confirm("Are you sure you want to permanently delete this student and all their associated data (subjects, progress, work, doubts)? This action cannot be undone.")) {
            return;
        }

        setIsLoading(true);
        try {
            const collectionsToSearch = ["chapterProgress", "workItems", "doubts", "tests", "attendance"];
            const relatedDocsPromises = collectionsToSearch.map(coll => 
                getDocs(query(collection(db, coll), where("studentId", "==", id)))
            );
            const relatedDocsSnapshots = await Promise.all(relatedDocsPromises);

            const operations: WriteOperation[] = [];
            operations.push({ type: 'delete', collection: 'students', id });
            operations.push({ type: 'delete', collection: 'subjects', id });

            relatedDocsSnapshots.forEach((snapshot, index) => {
                snapshot.forEach(doc => {
                    operations.push({ type: 'delete', collection: collectionsToSearch[index], id: doc.id });
                });
            });
            
            await executeChunkedWrites(db, operations);
            
            setViewingStudent(null);
            // Data will be automatically updated via real-time listeners 
        } catch (error) {
            console.error("Error deleting student and their data:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleFilterChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    }, []);

    const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
    }, []);

    const handleCardClick = (student: Student) => {
        setViewingStudent(student);
    };

    const filteredStudents = useMemo(() => {
        return students.filter(student => {
            if (student.isArchived !== showArchived) return false;
            if (filters.board && student.board !== filters.board) return false;
            if (filters.grade && student.grade.toString() !== filters.grade) return false;
            if (filters.batch && student.batch !== filters.batch) return false;
            if (searchQuery && !student.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
            return true;
        });
    }, [students, showArchived, filters, searchQuery]);

    const renderPageContent = () => {
        switch (currentPage) {
            case 'subjects':
                return (
                    <SubjectManagerPage 
                        students={students}
                        allStudentSubjects={allStudentSubjects}
                        onSaveSubjects={handleSaveSubjects}
                    />
                );
            case 'syllabus':
                 return (
                    <SyllabusProgressPage 
                        students={students}
                        allStudentSubjects={allStudentSubjects}
                        chapterProgress={chapterProgress}
                        onSaveChapterProgress={handleSaveChapterProgress}
                    />
                );
            case 'work-pool':
                return (
                    <WorkPoolPage
                        students={students}
                        allStudentSubjects={allStudentSubjects}
                        workItems={workItems}
                        onSaveWorkItem={handleSaveWorkItem}
                        onDeleteWorkItem={handleDeleteWorkItem}
                    />
                );
            case 'doubts':
                return (
                    <DoubtBoxPage
                        students={students}
                        allStudentSubjects={allStudentSubjects}
                        workItems={workItems}
                        doubts={doubts}
                        onSaveDoubt={handleSaveDoubt}
                        onDeleteDoubt={handleDeleteDoubt}
                        onSaveWorkItem={handleSaveWorkItem}
                        onResolveDoubt={handleResolveDoubt}
                        onConvertToTask={handleConvertToTask}
                    />
                );
            case 'attendance':
                return (
                    <AttendancePage
                        students={students.filter(s => !s.isArchived)}
                        attendance={attendance}
                        onSaveAttendance={handleSaveAttendance}
                    />
                );
            case 'tests':
                return (
                    <TestTrackerPage
                        students={students}
                        allStudentSubjects={allStudentSubjects}
                        tests={tests}
                        onSaveTest={handleSaveTest}
                        onDeleteTest={handleDeleteTest}
                    />
                );
            case 'students':
            default:
                return (
                    <>
                        <FilterBar 
                            filters={filters} 
                            onFilterChange={handleFilterChange} 
                            onClearFilters={clearFilters}
                            searchQuery={searchQuery}
                            onSearchChange={handleSearchChange} 
                        />
                        <div className="flex items-center mb-4 mt-6">
                            <input
                                type="checkbox"
                                id="showArchived"
                                checked={showArchived}
                                onChange={() => setShowArchived(!showArchived)}
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <label htmlFor="showArchived" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                                Show Archived Students
                            </label>
                        </div>
                        {filteredStudents.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {filteredStudents.map(student => (
                                    <StudentCard key={student.id} student={student} onClick={handleCardClick} />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                                <h3 className="text-xl font-semibold">No {showArchived ? 'archived' : 'active'} students found.</h3>
                                <p>Try adjusting your search or filters.</p>
                            </div>
                        )}
                    </>
                );
        }
    }

    const getPageTitle = () => {
        switch (currentPage) {
            case 'subjects': return 'Subject Manager';
            case 'syllabus': return 'Syllabus Progress';
            case 'work-pool': return 'Work Pool';
            case 'doubts': return 'Doubt Box';
            case 'attendance': return 'Attendance Tracker';
            case 'tests': return 'Test Tracker';
            case 'students':
            default: return 'Student Directory';
        }
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-light-bg dark:bg-dark-bg">
                <div className="text-2xl font-semibold text-gray-700 dark:text-gray-300">Loading Dashboard...</div>
            </div>
        );
    }

    return (
        <div className="relative min-h-screen">
            {!isOnline && <OfflineModeBanner />}
            <Sidebar
                isExpanded={isSidebarExpanded}
                onHover={setIsSidebarExpanded}
                currentPage={currentPage}
                onNavigate={setCurrentPage}
            />
             <div 
                className="flex-grow transition-all duration-300"
                style={{ 
                    marginLeft: isSidebarExpanded ? '220px' : '60px',
                    paddingTop: !isOnline ? '32px' : '0',
                    filter: !isOnline ? 'grayscale(60%)' : 'none',
                    opacity: !isOnline ? 0.9 : 1,
                }}
            >
                <header className="flex justify-between items-center h-20 px-8">
                    <h1 className="text-2xl font-bold">
                        {getPageTitle()}
                    </h1>
                    <div className="flex items-center space-x-4">
                        <ConnectionStatusIndicator isOnline={isOnline} />
                        {currentPage === 'students' && (
                             <button
                                onClick={() => setEditingStudent({})}
                                className="bg-brand-blue text-white h-10 px-4 rounded-md hover:bg-blue-600 transition-colors text-sm font-semibold"
                            >
                                + Add Student
                            </button>
                        )}
                        <button 
                            onClick={() => setDarkMode(!darkMode)} 
                            className="p-2 rounded-full bg-gray-200 dark:bg-gray-700 text-lg"
                        >
                            {darkMode ? '☀️' : '🌙'}
                        </button>
                    </div>
                </header>
                <main className="p-8 pt-0">
                    {renderPageContent()}
                </main>
            </div>


            {editingStudent && (
                <StudentForm 
                    student={editingStudent}
                    onSave={handleSaveStudent}
                    onCancel={() => setEditingStudent(null)}
                />
            )}

            {viewingStudent && (
                <StudentDrawer
                    student={viewingStudent}
                    onClose={() => setViewingStudent(null)}
                    onEdit={(student) => {
                        setViewingStudent(null);
                        setEditingStudent(student);
                    }}
                    onArchive={handleArchive}
                    onDelete={handleDelete}
                />
            )}
        </div>
    );
};

export default App;
