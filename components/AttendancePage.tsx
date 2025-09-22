
import React, { useState, useEffect, useCallback } from 'react';
import { Student, AttendanceRecord, AttendanceStatus } from '../types';

interface AttendancePageProps {
    students: Student[];
    attendance: AttendanceRecord[];
    onSaveAttendance: (record: AttendanceRecord) => void;
}

const ATTENDANCE_STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];
const STATUS_STYLES: Record<AttendanceStatus, { bg: string, text: string, border: string }> = {
    Present: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-800 dark:text-green-200', border: 'border-green-500' },
    Absent: { bg: 'bg-red-100 dark:bg-red-900', text: 'text-red-800 dark:text-red-200', border: 'border-red-500' },
    Late: { bg: 'bg-yellow-100 dark:bg-yellow-900', text: 'text-yellow-800 dark:text-yellow-200', border: 'border-yellow-500' },
    Excused: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-800 dark:text-blue-200', border: 'border-blue-500' },
};

const AttendancePage: React.FC<AttendancePageProps> = ({ students, attendance, onSaveAttendance }) => {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [dailyRecord, setDailyRecord] = useState<AttendanceRecord['records']>({});
    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        const recordForDate = attendance.find(a => a.id === selectedDate);
        const initialRecord = students.reduce((acc, student) => {
            acc[student.id] = { status: 'Present', note: '' }; // Default to Present
            return acc;
        }, {} as AttendanceRecord['records']);
        
        if (recordForDate) {
            // Merge saved data with the full student list
            Object.keys(initialRecord).forEach(studentId => {
                if(recordForDate.records[studentId]) {
                    initialRecord[studentId] = recordForDate.records[studentId];
                }
            });
            setDailyRecord(initialRecord);
        } else {
            setDailyRecord(initialRecord);
        }
        setHasChanges(false);
    }, [selectedDate, attendance, students]);

    const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
        setDailyRecord(prev => ({
            ...prev,
            [studentId]: { ...prev[studentId], status }
        }));
        setHasChanges(true);
    };

    const handleSave = () => {
        const newRecord: AttendanceRecord = {
            id: selectedDate,
            date: selectedDate,
            records: dailyRecord
        };
        onSaveAttendance(newRecord);
        setHasChanges(false);
    };

    const stats = Object.values(dailyRecord).reduce((acc, record) => {
        acc[record.status] = (acc[record.status] || 0) + 1;
        return acc;
    }, {} as { [key in AttendanceStatus]?: number });

    return (
        <div>
            <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400 max-w-3xl">
                Track daily student attendance. Select a date to view or update records. All students default to 'Present'.
            </p>
            <div className="bg-light-card dark:bg-dark-card p-4 rounded-2xl shadow-sm mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    <label htmlFor="attendance-date" className="font-semibold">Select Date:</label>
                    <input
                        type="date"
                        id="attendance-date"
                        value={selectedDate}
                        onChange={e => setSelectedDate(e.target.value)}
                        className="p-2 rounded-lg border border-gray-300 dark:bg-gray-700 dark:border-gray-600"
                    />
                </div>
                <button
                    onClick={handleSave}
                    disabled={!hasChanges}
                    className="w-full sm:w-auto h-10 px-6 rounded-lg bg-brand-blue text-white hover:bg-blue-600 text-sm font-semibold transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    Save Changes
                </button>
            </div>
            
            <div className="bg-light-card dark:bg-dark-card p-4 rounded-2xl shadow-sm mb-6 flex justify-around items-center gap-4">
                {ATTENDANCE_STATUSES.map(status => (
                    <div key={status} className="text-center">
                        <p className={`text-2xl font-bold ${STATUS_STYLES[status].text}`}>{stats[status] || 0}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{status}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {students.map(student => (
                    <div key={student.id} className={`bg-light-card dark:bg-dark-card p-4 rounded-lg shadow-sm border-l-4 ${STATUS_STYLES[dailyRecord[student.id]?.status || 'Present'].border}`}>
                        <h4 className="font-semibold text-gray-800 dark:text-gray-200">{student.name}</h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{student.batch} ({student.timeSlot})</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {ATTENDANCE_STATUSES.map(status => (
                                <button
                                    key={status}
                                    onClick={() => handleStatusChange(student.id, status)}
                                    className={`px-2 py-1 text-xs font-semibold rounded-full transition-all ${
                                        dailyRecord[student.id]?.status === status
                                        ? `${STATUS_STYLES[status].bg} ${STATUS_STYLES[status].text}`
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                                    }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AttendancePage;
