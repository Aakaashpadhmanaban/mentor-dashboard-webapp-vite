
import React, { useState, useMemo } from 'react';
import { Student, SubjectData, Test } from '../types';
import TestForm from './TestForm';
import TestTable from './TestTable';
import { BOARDS, GRADES } from '../constants';

interface TestTrackerPageProps {
    students: Student[];
    allStudentSubjects: { [key: string]: { studentId: string; subjects: SubjectData[] } };
    tests: Test[];
    onSaveTest: (test: Test) => void;
    onDeleteTest: (testId: string) => void;
}

const TestTrackerPage: React.FC<TestTrackerPageProps> = ({ students, allStudentSubjects, tests, onSaveTest, onDeleteTest }) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTest, setEditingTest] = useState<Test | null>(null);

    const handleOpenForm = (test: Test | null = null) => {
        setEditingTest(test);
        setIsFormOpen(true);
    };

    return (
        <div>
             <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400 max-w-3xl">
                Schedule, track, and grade student tests. Click 'Add New Test' to get started or edit an existing entry from the table.
            </p>

            <div className="flex justify-end mb-6">
                 <button
                    onClick={() => handleOpenForm()}
                    className="bg-brand-blue text-white h-10 px-4 rounded-md hover:bg-blue-600 transition-colors text-sm font-semibold"
                >
                    + Add New Test
                </button>
            </div>

            <TestTable 
                tests={tests}
                students={students}
                onEdit={handleOpenForm}
                onDelete={onDeleteTest}
            />

            {isFormOpen && (
                <TestForm
                    students={students}
                    allStudentSubjects={allStudentSubjects}
                    test={editingTest}
                    onSave={onSaveTest}
                    onCancel={() => setIsFormOpen(false)}
                />
            )}
        </div>
    );
};

export default TestTrackerPage;
