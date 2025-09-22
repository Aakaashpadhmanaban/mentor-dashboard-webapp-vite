
import React, { useMemo } from 'react';
import { Test, Student, TestStatus } from '../types';
import EditIcon from './icons/EditIcon';
import DeleteIcon from './icons/DeleteIcon';

interface TestTableProps {
    tests: Test[];
    students: Student[];
    onEdit: (test: Test) => void;
    onDelete: (testId: string) => void;
}

const STATUS_STYLES: Record<TestStatus, string> = {
    Scheduled: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    Completed: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    Graded: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
};

const TestTable: React.FC<TestTableProps> = ({ tests, students, onEdit, onDelete }) => {
    const studentMap = useMemo(() => new Map(students.map(s => [s.id, s.name])), [students]);

    const sortedTests = useMemo(() => {
        return [...tests].sort((a, b) => new Date(b.testDate).getTime() - new Date(a.testDate).getTime());
    }, [tests]);

    return (
        <div className="bg-light-card dark:bg-dark-card p-6 rounded-2xl shadow-sm">
            <h3 className="text-xl font-bold mb-4">All Tests</h3>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                     <thead className="bg-gray-50 dark:bg-white/10 text-xs text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        <tr>
                            <th scope="col" className="px-4 py-3">Student</th>
                            <th scope="col" className="px-4 py-3">Subject & Chapter</th>
                            <th scope="col" className="px-4 py-3">Test Type</th>
                            <th scope="col" className="px-4 py-3">Date</th>
                            <th scope="col" className="px-4 py-3">Score</th>
                            <th scope="col" className="px-4 py-3">Status</th>
                            <th scope="col" className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedTests.length > 0 ? sortedTests.map((test) => (
                             <tr key={test.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/5">
                                <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{studentMap.get(test.studentId) || 'Unknown'}</td>
                                <td className="px-4 py-3">
                                    <div>{test.subject}</div>
                                    <div className="text-xs text-gray-500">{test.chapterName || 'General'}</div>
                                </td>
                                <td className="px-4 py-3">{test.testType}</td>
                                <td className="px-4 py-3">{test.testDate}</td>
                                <td className="px-4 py-3">
                                    {test.marksObtained !== undefined ? `${test.marksObtained} / ${test.totalMarks}` : 'N/A'}
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${STATUS_STYLES[test.status]}`}>
                                        {test.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <div className="flex items-center justify-end space-x-2">
                                        <button onClick={() => onEdit(test)} title="Edit Test" className="p-1.5 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700">
                                            <EditIcon className="h-4 w-4" />
                                        </button>
                                        <button onClick={() => onDelete(test.id)} title="Delete Test" className="p-1.5 rounded text-gray-500 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50">
                                            <DeleteIcon className="h-4 w-4" />
                                        </button>
                                    </div>
                                </td>
                             </tr>
                        )) : (
                            <tr>
                                <td colSpan={7} className="text-center py-10 text-gray-500">
                                    No tests found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default TestTable;
