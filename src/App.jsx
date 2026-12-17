import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import './App.css';

const STORAGE_KEY = 'standalone_attendance_system_v1';

const SUBJECTS = [
  'React & Frontend',
  'Database Management Systems',
  'Computer Networks',
  'Operating Systems',
];

const DEPARTMENTS = ['BCA', 'B.Sc IT', 'MCA'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
const SECTIONS = ['A', 'B', 'C'];

const STATUS_OPTIONS = [
  { code: 'P', label: 'Present (P)' },
  { code: 'A', label: 'Absent (A)' },
  { code: 'PL', label: 'Internship Placed (PL)' },
  { code: 'E', label: 'Official Engagement (E)' },
  { code: 'L', label: 'Late (L)' },
];

const initialStudents = [
  {
    studentId: '231001102632',
    name: 'Riya Adhikary',
    department: 'BCA',
    semester: '6th',
    section: 'B',
    email: 'riya.2632@example.edu',
  },
  {
    studentId: '231001102629',
    name: 'Eshita Sen',
    department: 'BCA',
    semester: '6th',
    section: 'B',
    email: 'eshita.2629@example.edu',
  },
  {
    studentId: '231001102618',
    name: 'Arjun Chatterjee',
    department: 'BCA',
    semester: '6th',
    section: 'B',
    email: 'arjun.2618@example.edu',
  },
  {
    studentId: '231001102641',
    name: 'Megha Mondal',
    department: 'BCA',
    semester: '6th',
    section: 'A',
    email: 'megha.2641@example.edu',
  },
  {
    studentId: '231001102655',
    name: 'Sourav Ghosh',
    department: 'B.Sc IT',
    semester: '4th',
    section: 'A',
    email: 'sourav.2655@example.edu',
  },
];

const initialAttendanceRecords = {
  '231001102632__React & Frontend__2026-12-10': {
    studentId: '231001102632',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-10',
    status: 'P',
  },
  '231001102629__React & Frontend__2026-12-10': {
    studentId: '231001102629',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-10',
    status: 'P',
  },
  '231001102618__React & Frontend__2026-12-10': {
    studentId: '231001102618',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-10',
    status: 'A',
  },
  '231001102632__React & Frontend__2026-12-12': {
    studentId: '231001102632',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-12',
    status: 'PL',
  },
  '231001102629__React & Frontend__2026-12-12': {
    studentId: '231001102629',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-12',
    status: 'E',
  },
  '231001102618__React & Frontend__2026-12-12': {
    studentId: '231001102618',
    subject: 'React & Frontend',
    semester: '6th',
    section: 'B',
    date: '2026-12-12',
    status: 'L',
  },
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const savedState = loadSavedState();

const initialState = {
  students: {
    list: Array.isArray(savedState?.students?.list)
      ? savedState.students.list
      : initialStudents,
  },
  attendance: {
    records:
      savedState?.attendance?.records &&
      typeof savedState.attendance.records === 'object'
        ? savedState.attendance.records
        : initialAttendanceRecords,
    syncStatus: 'idle',
    lastSyncedAt: null,
  },
  filters: {
    searchQuery: '',
    departmentFilter: 'All',
    semesterFilter: 'All',
    sectionFilter: 'All',
    classDate: '2026-12-14',
    classSubject: SUBJECTS[0],
    classSemester: '6th',
    classSection: 'B',
    thresholdPercent: 45,
    reportMode: 'daily', // 'daily' | 'monthly'
    reportMonth: '2026-12',
    reportStudentId: 'All',
    reportSubject: 'All',
    reportSemester: 'All',
    reportStartDate: '2026-12-01',
    reportEndDate: '2026-12-31',
  },
};

function attendanceReducer(state, action) {
  switch (action.type) {
    case 'students/add': {
      const exists = state.students.list.some(
        (s) => s.studentId.toLowerCase() === action.payload.studentId.toLowerCase()
      );
      if (exists) return state;
      return {
        ...state,
        students: { list: [...state.students.list, action.payload] },
      };
    }
    case 'students/update': {
      const { originalId, updated } = action.payload;
      return {
        ...state,
        students: {
          list: state.students.list.map((s) =>
            s.studentId === originalId ? { ...s, ...updated } : s
          ),
        },
      };
    }
    case 'students/delete': {
      const targetId = action.payload;
      const nextRecords = {};
      Object.entries(state.attendance.records).forEach(([k, rec]) => {
        if (rec.studentId !== targetId) nextRecords[k] = rec;
      });
      return {
        ...state,
        students: {
          list: state.students.list.filter((s) => s.studentId !== targetId),
        },
        attendance: { ...state.attendance, records: nextRecords },
      };
    }
    case 'attendance/markOrUpdate': {
      const { studentId, subject, semester, section, date, status } =
        action.payload;
      if (!studentId || !subject || !date || !status) return state;
      const key = `${studentId}__${subject}__${date}`;
      return {
        ...state,
        attendance: {
          ...state.attendance,
          records: {
            ...state.attendance.records,
            [key]: { studentId, subject, semester, section, date, status },
          },
        },
      };
    }
    case 'attendance/syncStart':
      return {
        ...state,
        attendance: { ...state.attendance, syncStatus: 'loading' },
      };
    case 'attendance/syncSuccess':
      return {
        ...state,
        attendance: {
          ...state.attendance,
          syncStatus: 'succeeded',
          lastSyncedAt: action.payload,
        },
      };
    case 'filters/set':
      return {
        ...state,
        filters: { ...state.filters, [action.key]: action.value },
      };
    default:
      return state;
  }
}

function AttendancePercentageChart({ studentSummaries, thresholdPercent }) {
  if (!studentSummaries || studentSummaries.length === 0) {
    return (
      <p className="empty-hint">No student attendance data for chart.</p>
    );
  }

  const barW = 54;
  const gap = 22;
  const padLeft = 40;
  const padTop = 24;
  const chartH = 150;
  const totalW = Math.max(
    320,
    padLeft + studentSummaries.length * (barW + gap) + 20
  );
  const totalH = chartH + padTop + 42;
  const thresholdY = padTop + chartH - (thresholdPercent / 100) * chartH;

  return (
    <div className="chart-scroll-box">
      <svg
        viewBox={`0 0 ${totalW} ${totalH}`}
        className="att-chart-svg"
        role="img"
        aria-label="Student attendance percentage chart"
      >
        <line
          x1={padLeft}
          y1={padTop + chartH}
          x2={totalW - 12}
          y2={padTop + chartH}
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        <line
          x1={padLeft}
          y1={padTop}
          x2={totalW - 12}
          y2={padTop}
          stroke="#e2e8f0"
          strokeDasharray="4 4"
        />
        <text x={padLeft - 6} y={padTop + 5} textAnchor="end" className="svg-lbl">
          100%
        </text>
        <text
          x={padLeft - 6}
          y={padTop + chartH}
          textAnchor="end"
          className="svg-lbl"
        >
          0%
        </text>

        <line
          x1={padLeft}
          y1={thresholdY}
          x2={totalW - 12}
          y2={thresholdY}
          stroke="#dc2626"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={totalW - 14}
          y={thresholdY - 4}
          textAnchor="end"
          className="svg-thresh"
        >
          Threshold {thresholdPercent}%
        </text>

        {studentSummaries.map((item, idx) => {
          const x = padLeft + idx * (barW + gap) + 8;
          const h = (item.percentage / 100) * chartH;
          const y = padTop + chartH - h;
          const fill = item.belowThreshold ? '#dc2626' : '#2563eb';

          return (
            <g key={item.studentId}>
              <rect x={x} y={y} width={barW} height={h} rx="5" fill={fill} />
              <text
                x={x + barW / 2}
                y={Math.max(12, y - 5)}
                textAnchor="middle"
                className="svg-val"
              >
                {item.percentage}%
              </text>
              <text
                x={x + barW / 2}
                y={padTop + chartH + 16}
                textAnchor="middle"
                className="svg-lbl"
              >
                {item.name.split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function App() {
  const [state, rawDispatch] = useReducer(attendanceReducer, initialState);

  const dispatch = useCallback((action) => {
    if (action?.type) {
      console.log(`[Attendance Store] ${action.type}`);
    }
    rawDispatch(action);
  }, []);

  const {
    students: { list: allStudents },
    attendance: { records: attendanceRecords, syncStatus, lastSyncedAt },
    filters,
  } = state;

  const [studentForm, setStudentForm] = useState({
    studentId: '',
    name: '',
    department: 'BCA',
    semester: '6th',
    section: 'B',
    email: '',
  });
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentError, setStudentError] = useState('');
  const [attendanceNotice, setAttendanceNotice] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          students: { list: allStudents },
          attendance: { records: attendanceRecords },
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [allStudents, attendanceRecords]);

  const setFilter = useCallback(
    (key, value) => dispatch({ type: 'filters/set', key, value }),
    [dispatch]
  );

  const handleSyncStore = async () => {
    dispatch({ type: 'attendance/syncStart' });
    await new Promise((r) => setTimeout(r, 300));
    dispatch({
      type: 'attendance/syncSuccess',
      payload: new Date().toLocaleTimeString(),
    });
  };

  const filteredStudents = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return allStudents.filter((s) => {
      const matchesSearch =
        !q ||
        s.studentId.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q);
      const matchesDept =
        filters.departmentFilter === 'All' ||
        s.department === filters.departmentFilter;
      const matchesSem =
        filters.semesterFilter === 'All' || s.semester === filters.semesterFilter;
      const matchesSec =
        filters.sectionFilter === 'All' || s.section === filters.sectionFilter;
      return matchesSearch && matchesDept && matchesSem && matchesSec;
    });
  }, [
    allStudents,
    filters.searchQuery,
    filters.departmentFilter,
    filters.semesterFilter,
    filters.sectionFilter,
  ]);

  const classStudents = useMemo(() => {
    return allStudents.filter(
      (s) =>
        s.semester === filters.classSemester &&
        s.section === filters.classSection
    );
  }, [allStudents, filters.classSemester, filters.classSection]);

  const report = useMemo(() => {
    const allRecords = Object.values(attendanceRecords);

    const filteredRecords = allRecords.filter((rec) => {
      const student = allStudents.find((s) => s.studentId === rec.studentId);
      const matchesStudent =
        filters.reportStudentId === 'All' ||
        rec.studentId === filters.reportStudentId;
      const matchesSubject =
        filters.reportSubject === 'All' || rec.subject === filters.reportSubject;
      const recSemester = rec.semester || student?.semester || '';
      const matchesSemester =
        filters.reportSemester === 'All' || recSemester === filters.reportSemester;

      let matchesDate = true;
      if (filters.reportMode === 'daily') {
        const afterStart =
          !filters.reportStartDate || rec.date >= filters.reportStartDate;
        const beforeEnd =
          !filters.reportEndDate || rec.date <= filters.reportEndDate;
        matchesDate = afterStart && beforeEnd;
      } else if (filters.reportMode === 'monthly') {
        matchesDate =
          !filters.reportMonth || (rec.date || '').startsWith(filters.reportMonth);
      }

      return matchesStudent && matchesSubject && matchesSemester && matchesDate;
    });

    const presentCount = filteredRecords.filter((r) => r.status === 'P').length;
    const absentCount = filteredRecords.filter((r) => r.status === 'A').length;
    const lateCount = filteredRecords.filter((r) => r.status === 'L').length;
    const placedCount = filteredRecords.filter((r) => r.status === 'PL').length;
    const engagementCount = filteredRecords.filter((r) => r.status === 'E').length;

    const studentSummaries = allStudents
      .filter((s) => {
        const matchesStudent =
          filters.reportStudentId === 'All' ||
          s.studentId === filters.reportStudentId;
        const matchesSem =
          filters.reportSemester === 'All' || s.semester === filters.reportSemester;
        return matchesStudent && matchesSem;
      })
      .map((student) => {
        const sRecords = filteredRecords.filter(
          (r) => r.studentId === student.studentId
        );
        const totalClasses = sRecords.length;
        const attendedClasses = sRecords.filter((r) => r.status !== 'A').length;
        const percentage =
          totalClasses > 0
            ? Number(((attendedClasses / totalClasses) * 100).toFixed(1))
            : 0;
        const belowThreshold =
          totalClasses > 0 && percentage < filters.thresholdPercent;

        return {
          ...student,
          totalClasses,
          attendedClasses,
          percentage,
          belowThreshold,
        };
      });

    const belowThresholdStudents = studentSummaries.filter(
      (item) => item.belowThreshold
    );

    const bySubjectMap = {};
    filteredRecords.forEach((rec) => {
      if (!bySubjectMap[rec.subject]) {
        bySubjectMap[rec.subject] = {
          subject: rec.subject,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          placed: 0,
          engagement: 0,
        };
      }
      bySubjectMap[rec.subject].total += 1;
      if (rec.status === 'P') bySubjectMap[rec.subject].present += 1;
      if (rec.status === 'A') bySubjectMap[rec.subject].absent += 1;
      if (rec.status === 'L') bySubjectMap[rec.subject].late += 1;
      if (rec.status === 'PL') bySubjectMap[rec.subject].placed += 1;
      if (rec.status === 'E') bySubjectMap[rec.subject].engagement += 1;
    });

    const byDateMap = {};
    filteredRecords.forEach((rec) => {
      if (!byDateMap[rec.date]) {
        byDateMap[rec.date] = {
          date: rec.date,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        };
      }
      byDateMap[rec.date].total += 1;
      if (rec.status === 'P') byDateMap[rec.date].present += 1;
      if (rec.status === 'A') byDateMap[rec.date].absent += 1;
      if (rec.status === 'L') byDateMap[rec.date].late += 1;
    });

    return {
      totalStudents: allStudents.length,
      presentCount,
      absentCount,
      lateCount,
      placedCount,
      engagementCount,
      filteredRecords,
      studentSummaries,
      belowThresholdStudents,
      bySubject: Object.values(bySubjectMap),
      byDate: Object.values(byDateMap).sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    };
  }, [allStudents, attendanceRecords, filters]);

  const handleStudentInput = (e) => {
    const { name, value } = e.target;
    setStudentForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveStudent = (e) => {
    e.preventDefault();
    setStudentError('');

    if (
      !studentForm.studentId.trim() ||
      !studentForm.name.trim() ||
      !studentForm.email.trim()
    ) {
      setStudentError('Student ID, Name, and Email are required.');
      return;
    }

    const cleanStudent = {
      studentId: studentForm.studentId.trim(),
      name: studentForm.name.trim(),
      department: studentForm.department,
      semester: studentForm.semester,
      section: studentForm.section,
      email: studentForm.email.trim(),
    };

    if (editingStudentId) {
      dispatch({
        type: 'students/update',
        payload: { originalId: editingStudentId, updated: cleanStudent },
      });
      setEditingStudentId(null);
    } else {
      const duplicate = allStudents.some(
        (s) => s.studentId.toLowerCase() === cleanStudent.studentId.toLowerCase()
      );
      if (duplicate) {
        setStudentError('A student with this Student ID already exists.');
        return;
      }
      dispatch({ type: 'students/add', payload: cleanStudent });
    }

    setStudentForm({
      studentId: '',
      name: '',
      department: 'BCA',
      semester: '6th',
      section: 'B',
      email: '',
    });
  };

  const handleEditStudentClick = (student) => {
    setEditingStudentId(student.studentId);
    setStudentForm({ ...student });
    setStudentError('');
  };

  const handleDeleteStudentClick = (studentId) => {
    dispatch({ type: 'students/delete', payload: studentId });
    if (editingStudentId === studentId) setEditingStudentId(null);
  };

  const handleMarkStatus = (student, nextStatus) => {
    if (!filters.classDate || !filters.classSubject) {
      setAttendanceNotice('Please select both Date and Subject first.');
      return;
    }
    const key = `${student.studentId}__${filters.classSubject}__${filters.classDate}`;
    const alreadyExists = Boolean(attendanceRecords[key]);

    dispatch({
      type: 'attendance/markOrUpdate',
      payload: {
        studentId: student.studentId,
        subject: filters.classSubject,
        semester: filters.classSemester,
        section: filters.classSection,
        date: filters.classDate,
        status: nextStatus,
      },
    });

    setAttendanceNotice(
      alreadyExists
        ? `Updated attendance for ${student.name} (${filters.classSubject}, ${filters.classDate}) to ${nextStatus} (duplicate prevented).`
        : `Marked ${student.name} as ${nextStatus} for ${filters.classSubject} on ${filters.classDate}.`
    );
  };

  const handleExportReportCSV = () => {
    const headers = [
      'Date',
      'Student ID',
      'Name',
      'Department',
      'Semester',
      'Section',
      'Subject',
      'Status',
    ];

    const rows = report.filteredRecords.map((rec) => {
      const st = allStudents.find((s) => s.studentId === rec.studentId);
      return [
        rec.date,
        `"${rec.studentId}"`,
        `"${(st?.name || 'Unknown').replace(/"/g, '""')}"`,
        `"${st?.department || ''}"`,
        `"${rec.semester || st?.semester || ''}"`,
        `"${rec.section || st?.section || ''}"`,
        `"${rec.subject.replace(/"/g, '""')}"`,
        rec.status,
      ];
    });

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${filters.reportMode}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="att-app">
      <header className="att-header">
        <div>
          <h1>Student Attendance Management System</h1>
          <p>
            Zero Extra Packages • Student CRUD • P/A/PL/E/L Attendance • Reports
            &amp; CSV Export
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn-sync"
            onClick={handleSyncStore}
            disabled={syncStatus === 'loading'}
          >
            {syncStatus === 'loading' ? 'Syncing...' : 'Sync Store'}
          </button>
          <button
            type="button"
            className="btn-csv"
            onClick={handleExportReportCSV}
          >
            Export CSV
          </button>
        </div>
      </header>

      {lastSyncedAt && (
        <div className="sync-bar">
          State persisted in localStorage • Last store sync: {lastSyncedAt}
        </div>
      )}

      <main className="att-main">
        <section className="kpi-row">
          <div className="kpi-box">
            <span>Total Students</span>
            <strong>{report.totalStudents}</strong>
          </div>
          <div className="kpi-box k-present">
            <span>Present (P)</span>
            <strong>{report.presentCount}</strong>
          </div>
          <div className="kpi-box k-absent">
            <span>Absent (A)</span>
            <strong>{report.absentCount}</strong>
          </div>
          <div className="kpi-box k-late">
            <span>Late (L)</span>
            <strong>{report.lateCount}</strong>
          </div>
          <div className="kpi-box k-special">
            <span>Placed (PL) / Eng. (E)</span>
            <strong>
              {report.placedCount} / {report.engagementCount}
            </strong>
          </div>
          <div className="kpi-box k-warn">
            <span>Below {filters.thresholdPercent}%</span>
            <strong>{report.belowThresholdStudents.length}</strong>
          </div>
        </section>

        <section className="panel">
          <h2>Student Records Management</h2>

          {studentError && <p className="err-msg">{studentError}</p>}

          <form onSubmit={handleSaveStudent} className="student-form">
            <input
              type="text"
              name="studentId"
              placeholder="Student ID (e.g., 231001102699)"
              value={studentForm.studentId}
              onChange={handleStudentInput}
            />
            <input
              type="text"
              name="name"
              placeholder="Student Name"
              value={studentForm.name}
              onChange={handleStudentInput}
            />
            <select
              name="department"
              value={studentForm.department}
              onChange={handleStudentInput}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              name="semester"
              value={studentForm.semester}
              onChange={handleStudentInput}
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  Sem {s}
                </option>
              ))}
            </select>
            <select
              name="section"
              value={studentForm.section}
              onChange={handleStudentInput}
            >
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Sec {sec}
                </option>
              ))}
            </select>
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={studentForm.email}
              onChange={handleStudentInput}
            />

            <div className="form-btn-row">
              <button type="submit" className="btn-primary">
                {editingStudentId ? 'Update Student' : 'Add Student'}
              </button>
              {editingStudentId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditingStudentId(null);
                    setStudentForm({
                      studentId: '',
                      name: '',
                      department: 'BCA',
                      semester: '6th',
                      section: 'B',
                      email: '',
                    });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="filter-grid">
            <input
              type="search"
              placeholder="Search by Student ID or Name..."
              value={filters.searchQuery}
              onChange={(e) => setFilter('searchQuery', e.target.value)}
            />
            <select
              value={filters.departmentFilter}
              onChange={(e) => setFilter('departmentFilter', e.target.value)}
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={filters.semesterFilter}
              onChange={(e) => setFilter('semesterFilter', e.target.value)}
            >
              <option value="All">All Semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  Sem {s}
                </option>
              ))}
            </select>
            <select
              value={filters.sectionFilter}
              onChange={(e) => setFilter('sectionFilter', e.target.value)}
            >
              <option value="All">All Sections</option>
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Sec {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Section</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="center-td">
                      No matching students found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => (
                    <tr key={st.studentId}>
                      <td><strong>{st.studentId}</strong></td>
                      <td>{st.name}</td>
                      <td>{st.department}</td>
                      <td>{st.semester}</td>
                      <td>{st.section}</td>
                      <td>{st.email}</td>
                      <td className="action-td">
                        <button
                          type="button"
                          className="btn-mini-edit"
                          onClick={() => handleEditStudentClick(st)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-mini-del"
                          onClick={() => handleDeleteStudentClick(st.studentId)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Mark &amp; Update Class Attendance</h2>

          <div className="class-selectors">
            <div className="field-item">
              <label htmlFor="cls-date">Date</label>
              <input
                id="cls-date"
                type="date"
                value={filters.classDate}
                onChange={(e) => setFilter('classDate', e.target.value)}
              />
            </div>

            <div className="field-item">
              <label htmlFor="cls-subject">Subject</label>
              <select
                id="cls-subject"
                value={filters.classSubject}
                onChange={(e) => setFilter('classSubject', e.target.value)}
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-item">
              <label htmlFor="cls-sem">Semester</label>
              <select
                id="cls-sem"
                value={filters.classSemester}
                onChange={(e) => setFilter('classSemester', e.target.value)}
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-item">
              <label htmlFor="cls-sec">Section</label>
              <select
                id="cls-sec"
                value={filters.classSection}
                onChange={(e) => setFilter('classSection', e.target.value)}
              >
                {SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {attendanceNotice && (
            <div className="notice-box">{attendanceNotice}</div>
          )}

          {classStudents.length === 0 ? (
            <p className="empty-hint">
              No students registered for Semester {filters.classSemester},
              Section {filters.classSection}.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Current Status</th>
                    <th>Mark / Update Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((st) => {
                    const key = `${st.studentId}__${filters.classSubject}__${filters.classDate}`;
                    const currentStatus =
                      attendanceRecords[key]?.status || 'Unmarked';

                    return (
                      <tr key={st.studentId}>
                        <td><strong>{st.studentId}</strong></td>
                        <td>{st.name}</td>
                        <td>
                          <span className={`code-badge code-${currentStatus}`}>
                            {currentStatus}
                          </span>
                        </td>
                        <td className="status-btn-group">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.code}
                              type="button"
                              className={
                                currentStatus === opt.code
                                  ? `att-btn code-${opt.code} selected`
                                  : 'att-btn'
                              }
                              onClick={() => handleMarkStatus(st, opt.code)}
                            >
                              {opt.code}
                            </button>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-top-flex">
            <h2>Attendance Percentages &amp; Threshold Alert</h2>
            <label className="threshold-control">
              <span>Threshold (%):</span>
              <input
                type="number"
                min="0"
                max="100"
                value={filters.thresholdPercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFilter(
                    'thresholdPercent',
                    Number.isNaN(val) ? 45 : Math.max(0, Math.min(100, val))
                  );
                }}
              />
            </label>
          </div>

          <AttendancePercentageChart
            studentSummaries={report.studentSummaries}
            thresholdPercent={filters.thresholdPercent}
          />

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Attended / Total</th>
                  <th>Attendance %</th>
                  <th>Threshold Status</th>
                </tr>
              </thead>
              <tbody>
                {report.studentSummaries.map((item) => (
                  <tr key={item.studentId}>
                    <td>{item.studentId}</td>
                    <td><strong>{item.name}</strong></td>
                    <td>
                      {item.attendedClasses} / {item.totalClasses}
                    </td>
                    <td><strong>{item.percentage}%</strong></td>
                    <td>
                      {item.belowThreshold ? (
                        <span className="warn-pill">
                          Below {filters.thresholdPercent}%
                        </span>
                      ) : (
                        <span className="ok-pill">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Daily &amp; Monthly Attendance Reports</h2>

          <div className="report-filters">
            <div className="field-item">
              <label>Report Type</label>
              <select
                value={filters.reportMode}
                onChange={(e) => setFilter('reportMode', e.target.value)}
              >
                <option value="daily">Daily / Date Range Report</option>
                <option value="monthly">Monthly Report</option>
              </select>
            </div>

            {filters.reportMode === 'monthly' ? (
              <div className="field-item">
                <label>Month</label>
                <input
                  type="month"
                  value={filters.reportMonth}
                  onChange={(e) => setFilter('reportMonth', e.target.value)}
                />
              </div>
            ) : (
              <>
                <div className="field-item">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={filters.reportStartDate}
                    onChange={(e) =>
                      setFilter('reportStartDate', e.target.value)
                    }
                  />
                </div>
                <div className="field-item">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={filters.reportEndDate}
                    onChange={(e) => setFilter('reportEndDate', e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="field-item">
              <label>Student</label>
              <select
                value={filters.reportStudentId}
                onChange={(e) => setFilter('reportStudentId', e.target.value)}
              >
                <option value="All">All Students</option>
                {allStudents.map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name} ({s.studentId})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-item">
              <label>Subject</label>
              <select
                value={filters.reportSubject}
                onChange={(e) => setFilter('reportSubject', e.target.value)}
              >
                <option value="All">All Subjects</option>
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-item">
              <label>Semester</label>
              <select
                value={filters.reportSemester}
                onChange={(e) => setFilter('reportSemester', e.target.value)}
              >
                <option value="All">All Semesters</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="summary-two-col">
            <div>
              <h3>Summary by Subject</h3>
              {report.bySubject.length === 0 ? (
                <p className="empty-hint">No subject records for filter.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Total</th>
                      <th>P</th>
                      <th>A</th>
                      <th>L</th>
                      <th>PL/E</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.bySubject.map((row) => (
                      <tr key={row.subject}>
                        <td>{row.subject}</td>
                        <td>{row.total}</td>
                        <td>{row.present}</td>
                        <td>{row.absent}</td>
                        <td>{row.late}</td>
                        <td>{row.placed + row.engagement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div>
              <h3>Summary by Date</h3>
              {report.byDate.length === 0 ? (
                <p className="empty-hint">No date records for filter.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Total</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byDate.map((row) => (
                      <tr key={row.date}>
                        <td>{row.date}</td>
                        <td>{row.total}</td>
                        <td>{row.present}</td>
                        <td>{row.absent}</td>
                        <td>{row.late}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;