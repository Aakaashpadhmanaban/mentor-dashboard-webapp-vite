

import React, { useState, useMemo, useEffect } from 'react';
import { Student, SubjectData, Test, TestStatus, TestType } from '../types';
import InputField from './form/InputField';
import SelectField from './form/SelectField';
import TextareaField from './form/TextareaField';

const TEST_STATUSES: TestStatus[] = ['Scheduled', 'Completed', 'Graded'];
const TEST_TYPES: TestType[] = ['Class Test', 'Unit Test', 'Mid-Term', 'Final Exam', 'Surprise Test'];

interface TestFormProps {
    students: Student[];
    allStudentSubjects: { [key: string]: { studentId: string; subjects: SubjectData[] } };
    test: Test | null;
    onSave: (test: Test) => void;
    onCancel: () => void;
}

const TestForm: React.FC<TestFormProps> = ({ students, allStudentSubjects, test, onSave, onCancel }) => {
    const isEditMode = !!test;
    const [formData, setFormData] = useState({
        studentId: test?.studentId || '',
        subject: test?.subject || '',
        chapter: test?.chapterNo ? `${test.chapterNo}::${test.chapterName}` : '',
        testType: test?.testType || '',
        testDate: test?.testDate || '',
        status: test?.status || 'Scheduled',
        totalMarks: test?.totalMarks?.toString() || '',
        marksObtained: test?.marksObtained?.toString() || '',
        notes: test?.notes || ''
    });

    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const studentSubjects = useMemo(() => {
        if (!formData.studentId) return [];
        return allStudentSubjects[formData.studentId]?.subjects || [];
    }, [formData.studentId, allStudentSubjects]);

    const chapterOptions = useMemo(() => {
        if (!formData.subject) return [];
        const selectedSubject = studentSubjects.find(s => s.subject === formData.subject);
        return selectedSubject?.chapters.map(c => ({
            label: `Ch ${c.no} – ${c.name}`,
            value: `${c.no}::${c.name}`
        })) || [];
    }, [formData.subject, studentSubjects]);

    useEffect(() => {
        if (!isEditMode) {
             setFormData(prev => ({ ...prev, subject: '', chapter: '' }));
        }
    }, [formData.studentId, isEditMode]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validate = (): boolean => {
        const newErrors: { [key: string]: string } = {};
        if (!formData.studentId) newErrors.studentId = 'Student is required';
        if (!formData.subject) newErrors.subject = 'Subject is required';
        if (!formData.testType) newErrors.testType = 'Test type is required';
        if (!formData.testDate) newErrors.testDate = 'Test date is required';
        if (!formData.totalMarks) newErrors.totalMarks = 'Total marks are required';
        else if (isNaN(Number(formData.totalMarks))) newErrors.totalMarks = 'Must be a number';

        if (formData.marksObtained && isNaN(Number(formData.marksObtained))) {
            newErrors.marksObtained = 'Must be a number';
        } else if (Number(formData.marksObtained) > Number(formData.totalMarks)) {
            newErrors.marksObtained = 'Cannot exceed total marks';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        
        const [chapterNo, chapterName] = formData.chapter ? formData.chapter.split('::') : [undefined, undefined];

        const finalTest: Test = {
            id: test?.id || `t_${Date.now()}`,
            studentId: formData.studentId,
            subject: formData.subject,
            testType: formData.testType as TestType,
            testDate: formData.testDate,
            status: formData.status as TestStatus,
            totalMarks: Number(formData.totalMarks),
        };

        if (chapterNo) finalTest.chapterNo = chapterNo;
        if (chapterName) finalTest.chapterName = chapterName;
        
        // Check for non-empty string for marks, including '0'
        if (formData.marksObtained.trim() !== '') {
            finalTest.marksObtained = Number(formData.marksObtained);
        }
        
        if (formData.notes.trim()) {
            finalTest.notes = formData.notes.trim();
        }
        
        onSave(finalTest);
        onCancel();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
             <div className="bg-light-card dark:bg-dark-card rounded-2xl shadow-lg p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold mb-6">{isEditMode ? 'Edit Test' : 'Add New Test'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="studentId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Student <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="studentId"
                            name="studentId"
                            value={formData.studentId}
                            onChange={handleChange}
                            className="mt-1 block w-full h-10 px-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 text-sm dark:bg-gray-700 dark:border-gray-600"
                        >
                            <option value="">Select Student</option>
                            {students.filter(s => !s.isArchived).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        {errors.studentId && <p className="text-red-500 text-xs mt-1">{errors.studentId}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField label="Subject" name="subject" value={formData.subject} onChange={handleChange} options={studentSubjects.map(s => s.subject)} error={errors.subject} required />
                        <div>
                            <label htmlFor="chapter" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Chapter (Optional)</label>
                            <select id="chapter" name="chapter" value={formData.chapter} onChange={handleChange} disabled={!formData.subject} className="mt-1 block w-full h-10 px-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 text-sm dark:bg-gray-700 dark:border-gray-600 disabled:bg-gray-100 dark:disabled:bg-gray-800">
                                <option value="">Select Chapter</option>
                                {chapterOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField label="Test Type" name="testType" value={formData.testType} onChange={handleChange} options={TEST_TYPES} error={errors.testType} required />
                        <InputField label="Test Date" name="testDate" type="date" value={formData.testDate} onChange={handleChange} error={errors.testDate} required />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                         <InputField label="Total Marks" name="totalMarks" type="number" value={formData.totalMarks} onChange={handleChange} error={errors.totalMarks} required />
                         <InputField label="Marks Obtained" name="marksObtained" type="number" value={formData.marksObtained} onChange={handleChange} error={errors.marksObtained} />
                         <SelectField label="Status" name="status" value={formData.status} onChange={handleChange} options={TEST_STATUSES} />
                    </div>
                    <TextareaField label="Notes (Optional)" name="notes" value={formData.notes} onChange={handleChange} />
                    <div className="flex justify-end space-x-4 pt-6">
                       <button type="button" onClick={onCancel} className="py-2 px-5 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-500 font-semibold">Cancel</button>
                       <button type="submit" className="h-10 px-4 rounded-md bg-brand-blue text-white hover:bg-blue-600 text-sm font-semibold">Save Test</button>
                   </div>
                </form>
             </div>
        </div>
    );
};

export default TestForm;