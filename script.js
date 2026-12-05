const STUDENTS_KEY = "alwael_students";
const CLASSES_KEY = "alwael_classes";
const TEACHERS_KEY = "alwael_teachers";
const GRADES_KEY = "alwael_grades";
const ATTENDANCE_KEY = "alwael_attendance";
const PAYMENTS_KEY = "alwael_payments";
const TIMETABLE_KEY = "alwael_timetable";
const WHATSAPP_TEMPLATES_KEY = "alwael_whatsapp_templates";
const GRADE_PASSWORD = "123788905";
const MONTHLY_FEE = 70;
let pendingStudentImport = [];

const studentFields = {
  name: ["name", "student name", "full name", "الاسم", "اسم الطالب", "الاسم الكامل", "اسم الطالب الكامل"],
  grade: ["grade", "class grade", "الصف", "المرحلة", "الصف الدراسي"],
  section: ["section", "class section", "الشعبة", "الشعبة الصفية"],
  guardianName: ["guardian", "parent", "parent name", "guardian name", "ولي الأمر", "اسم ولي الأمر"],
  phone: ["phone", "parent phone", "guardian phone", "mobile", "الهاتف", "هاتف ولي الأمر", "رقم ولي الأمر", "رقم الهاتف", "الجوال", "جوال ولي الأمر"],
  annualFee: ["annual fee", "yearly fee", "tuition", "tuition fee", "الرسوم السنوية", "قيمة الرسوم السنوية", "القسط السنوي"],
  fees: ["fees", "fee status", "payment status", "status", "حالة الرسوم", "حالة الدفع"],
  notes: ["notes", "note", "ملاحظات", "ملاحظة"],
  absences: ["absences", "absence", "الغيابات", "عدد الغيابات", "الغياب"]
};

function readStudents() {
  try {
    return JSON.parse(localStorage.getItem(STUDENTS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveStudents(students) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
}

function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function getValue(row, field) {
  const possible = studentFields[field];
  const keys = Object.keys(row);
  const normalizedAliases = possible.map(normalizeHeader);
  const match = keys.find((key) => normalizedAliases.includes(normalizeHeader(key))) ||
    keys.find((key) => {
      const normalizedKey = normalizeHeader(key);
      return normalizedAliases.some((alias) => alias.length > 2 && normalizedKey.includes(alias));
    });
  return match ? String(row[match] ?? "").trim() : "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function authorizeGradeChange() {
  const password = window.prompt("أدخل كلمة مرور تعديل العلامات:");
  if (password === null) return false;
  if (password !== GRADE_PASSWORD) {
    alert("كلمة المرور غير صحيحة.");
    return false;
  }
  return true;
}

function readClasses() {
  try {
    return JSON.parse(localStorage.getItem(CLASSES_KEY)) || [];
  } catch {
    return [];
  }
}

function saveClasses(classes) {
  localStorage.setItem(CLASSES_KEY, JSON.stringify(classes));
}

function readTeachers() {
  try {
    return JSON.parse(localStorage.getItem(TEACHERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTeachers(teachers) {
  localStorage.setItem(TEACHERS_KEY, JSON.stringify(teachers));
}

function ensureGradeOptions() {
  const grades = ["الحادي عشر", "توجيهي"];
  const selectors = [
    "#dashboardGradeFilter",
    "#studentGradeFilter",
    '#addClassForm select[name="grade"]'
  ];

  selectors.forEach((selector) => {
    const select = document.querySelector(selector);
    if (!select) return;
    const existingGrades = new Set([...select.options].map((option) => normalizeHeader(option.textContent)));
    grades.forEach((grade) => {
      if (existingGrades.has(normalizeHeader(grade))) return;
      const option = document.createElement("option");
      option.value = grade;
      option.textContent = grade;
      select.append(option);
    });
  });
}

function ensureTeacherSelect() {
  const form = document.querySelector("#addClassForm");
  const currentField = form?.querySelector('[name="advisor"]');
  if (!form || !currentField || currentField.tagName === "SELECT") return;

  const select = document.createElement("select");
  select.name = "advisorId";
  select.setAttribute("aria-label", "مربي الشعبة");
  select.innerHTML = '<option value="">اختر مربي الشعبة (اختياري)</option>';
  currentField.replaceWith(select);
}

function refreshTeacherOptions() {
  const select = document.querySelector('#addClassForm select[name="advisorId"]');
  if (!select) return;

  const currentTeacherId = select.value;
  const teachers = readTeachers();
  select.innerHTML = '<option value="">اختر مربي الشعبة (اختياري)</option>' +
    teachers.map((teacher) =>
      `<option value="${escapeHtml(teacher.id)}">${escapeHtml(teacher.name)}</option>`
    ).join("");
  if (teachers.some((teacher) => teacher.id === currentTeacherId)) {
    select.value = currentTeacherId;
  }
}

function readGrades() {
  try {
    return JSON.parse(localStorage.getItem(GRADES_KEY)) || {};
  } catch {
    return {};
  }
}

function saveGrades(grades) {
  localStorage.setItem(GRADES_KEY, JSON.stringify(grades));
}

function readAttendance() {
  try {
    return JSON.parse(localStorage.getItem(ATTENDANCE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveAttendance(attendance) {
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(attendance));
}

function readPayments() {
  try {
    return JSON.parse(localStorage.getItem(PAYMENTS_KEY)) || {};
  } catch {
    return {};
  }
}

function savePayments(payments) {
  localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
}

function readTimetable() {
  try {
    return JSON.parse(localStorage.getItem(TIMETABLE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveTimetable(timetable) {
  localStorage.setItem(TIMETABLE_KEY, JSON.stringify(timetable));
}

function readWhatsappTemplates() {
  try {
    const saved = JSON.parse(localStorage.getItem(WHATSAPP_TEMPLATES_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // Keep the default templates when saved data is invalid.
  }
  return [
    { id: "absence", name: "غياب", text: "السلام عليكم، نعلمكم أن الطالب {الاسم} تغيب اليوم {التاريخ}. مدرسة الوائل." },
    { id: "late", name: "تأخر", text: "السلام عليكم، وصل الطالب {الاسم} متأخرًا اليوم. نرجو الاهتمام." },
    { id: "incident", name: "حادثة", text: "السلام عليكم، حصلت حادثة تخص الطالب {الاسم}. نرجو التواصل مع الإدارة." },
    { id: "fees", name: "تذكير بقسط", text: "السلام عليكم، نذكّركم بقسط الطالب {الاسم} المستحق بقيمة {المبلغ}." },
    { id: "results", name: "نتائج", text: "السلام عليكم، نتائج الطالب {الاسم} جاهزة لدى الإدارة." }
  ];
}

function saveWhatsappTemplates(templates) {
  localStorage.setItem(WHATSAPP_TEMPLATES_KEY, JSON.stringify(templates));
}

function fillWhatsappTemplate(template) {
  const studentSelect = document.querySelector("#whatsappStudent");
  const student = readStudents().find((item) => item.id === studentSelect?.value);
  let text = template?.text || "";
  text = text
    .replaceAll("{الاسم}", student?.name || "")
    .replaceAll("{التاريخ}", new Date().toLocaleDateString("ar"))
    .replaceAll("{المبلغ}", "");
  const message = document.querySelector("#whatsappMessage");
  if (message) message.value = text;
}

function renderWhatsapp() {
  const studentSelect = document.querySelector("#whatsappStudent");
  const templateSelect = document.querySelector("#whatsappTemplate");
  const editor = document.querySelector("#whatsappTemplateEditor");
  if (!studentSelect || !templateSelect || !editor) return;

  const currentStudent = studentSelect.value;
  const students = readStudents();
  studentSelect.innerHTML = '<option value="">اختر طالبًا أو اكتب رقمًا يدويًا</option>' +
    students.map((student) =>
      `<option value="${escapeHtml(student.id)}">${escapeHtml(student.name)} - ${escapeHtml(student.phone || "بدون رقم")}</option>`
    ).join("");
  if ([...studentSelect.options].some((option) => option.value === currentStudent)) {
    studentSelect.value = currentStudent;
  }

  const templates = readWhatsappTemplates();
  const currentTemplate = templateSelect.value;
  templateSelect.innerHTML = '<option value="">رسالة خاصة بي</option>' +
    templates.map((template) =>
      `<option value="${escapeHtml(template.id)}">${escapeHtml(template.name)}</option>`
    ).join("");
  if ([...templateSelect.options].some((option) => option.value === currentTemplate)) {
    templateSelect.value = currentTemplate;
  }

  editor.innerHTML = templates.length
    ? templates.map((template) => `
      <div class="whatsappTemplateItem" data-template-id="${escapeHtml(template.id)}">
        <input class="whatsappTemplateName" value="${escapeHtml(template.name)}" aria-label="اسم القالب">
        <textarea class="whatsappTemplateText" rows="4" aria-label="نص القالب">${escapeHtml(template.text)}</textarea>
        <div class="studentActions">
          <button class="btn sm saveWhatsappTemplate" type="button" data-id="${escapeHtml(template.id)}">حفظ التعديل</button>
          <button class="btn sm alt deleteWhatsappTemplate" type="button" data-id="${escapeHtml(template.id)}">حذف</button>
        </div>
      </div>`).join("")
    : '<p class="emptyRow">لا توجد قوالب محفوظة.</p>';

  editor.querySelectorAll(".saveWhatsappTemplate").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".whatsappTemplateItem");
      const templatesNow = readWhatsappTemplates();
      const index = templatesNow.findIndex((template) => template.id === button.dataset.id);
      if (index < 0) return;
      const name = item.querySelector(".whatsappTemplateName").value.trim();
      const text = item.querySelector(".whatsappTemplateText").value.trim();
      if (!name || !text) {
        alert("أدخل اسم القالب ونص الرسالة.");
        return;
      }
      templatesNow[index] = { ...templatesNow[index], name, text };
      saveWhatsappTemplates(templatesNow);
      renderWhatsapp();
      alert("تم حفظ القالب.");
    });
  });

  editor.querySelectorAll(".deleteWhatsappTemplate").forEach((button) => {
    button.addEventListener("click", () => {
      if (!confirm("هل تريد حذف هذا القالب؟")) return;
      saveWhatsappTemplates(readWhatsappTemplates().filter((template) => template.id !== button.dataset.id));
      renderWhatsapp();
    });
  });
}

const timetableDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const defaultTimetablePeriods = [
  "08:00 - 08:45",
  "08:45 - 09:30",
  "09:30 - 10:15",
  "10:15 - 11:00",
  "11:00 - 11:45",
  "11:45 - 12:30",
  "12:30 - 13:15"
];

function refreshTimetableOptions() {
  const select = document.querySelector("#timetableClassFilter");
  if (!select) return;

  const current = select.value;
  const classes = readClasses();
  select.innerHTML = '<option value="">اختر الشعبة</option>' +
    classes.map((item) =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.grade)} - شعبة ${escapeHtml(item.name)}</option>`
    ).join("");
  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
  if (!select.value && classes.length) select.value = classes[0].id;
  renderTimetable();
}

function renderTimetable() {
  const select = document.querySelector("#timetableClassFilter");
  const container = document.querySelector("#timetableContainer");
  if (!select || !container) return;

  const classId = select.value;
  if (!classId) {
    container.innerHTML = '<div class="emptyRow">اختر شعبة لعرض جدولها الخاص.</div>';
    return;
  }

  const selectedClass = readClasses().find((item) => item.id === classId);
  if (!selectedClass) {
    container.innerHTML = '<div class="emptyRow">الشعبة غير موجودة.</div>';
    return;
  }

  const timetable = readTimetable();
  let periods = timetable[classId]?.periods;
  const holidays = Array.isArray(timetable[classId]?.holidays)
    ? timetable[classId].holidays
    : [];
  if (!Array.isArray(periods) || !periods.length) {
    periods = defaultTimetablePeriods.map((time) => ({
      time,
      subjects: {}
    }));
  }

  container.innerHTML = `
    <div class="timetableHeader">
      <h3>جدول ${escapeHtml(selectedClass.grade)} - شعبة ${escapeHtml(selectedClass.name)}</h3>
      <span class="note">${periods.length} حصص</span>
    </div>
    <div class="tw timetableTable">
      <table>
        <thead>
          <tr>
            <th>الوقت</th>
            ${timetableDays.map((day) => `
              <th>
                <div>${day}</div>
                <label class="holidayToggle">
                  <input class="timetableHoliday" type="checkbox" data-day="${escapeHtml(day)}" ${holidays.includes(day) ? "checked" : ""}>
                  يوم إجازة
                </label>
              </th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${periods.map((period, periodIndex) => `
            <tr>
              <td>
                <input class="timetableTime" type="text" value="${escapeHtml(period.time || "")}" aria-label="وقت الحصة">
              </td>
              ${timetableDays.map((day) => `
                <td>
                  <input class="timetableSubject" type="text" data-period="${periodIndex}" data-day="${escapeHtml(day)}"
                    value="${escapeHtml(holidays.includes(day) ? "إجازة" : (period.subjects?.[day] || ""))}"
                    placeholder="المادة" aria-label="${escapeHtml(day)} - المادة" ${holidays.includes(day) ? "disabled" : ""}>
                </td>`).join("")}
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function saveCurrentTimetable() {
  const select = document.querySelector("#timetableClassFilter");
  const container = document.querySelector("#timetableContainer");
  if (!select?.value) {
    alert("اختر شعبة أولًا.");
    return;
  }
  if (!container) return;

  const periods = [];
  const holidays = [...container.querySelectorAll(".timetableHoliday:checked")]
    .map((input) => input.dataset.day);
  container.querySelectorAll("tbody tr").forEach((row) => {
    const subjects = {};
    row.querySelectorAll(".timetableSubject").forEach((input) => {
      const subject = input.value.trim();
      if (subject && !holidays.includes(input.dataset.day)) subjects[input.dataset.day] = subject;
    });
    periods.push({
      time: row.querySelector(".timetableTime")?.value.trim() || "",
      subjects
    });
  });

  const timetable = readTimetable();
  timetable[select.value] = { periods, holidays };
  saveTimetable(timetable);
  renderTimetable();
  alert("تم حفظ جدول الشعبة بنجاح.");
}

function addTimetablePeriod() {
  const select = document.querySelector("#timetableClassFilter");
  if (!select?.value) {
    alert("اختر شعبة أولًا.");
    return;
  }

  const container = document.querySelector("#timetableContainer");
  const periods = [];
  const holidays = container
    ? [...container.querySelectorAll(".timetableHoliday:checked")].map((input) => input.dataset.day)
    : [];
  container?.querySelectorAll("tbody tr").forEach((row) => {
    const subjects = {};
    row.querySelectorAll(".timetableSubject").forEach((input) => {
      const subject = input.value.trim();
      if (subject && !holidays.includes(input.dataset.day)) subjects[input.dataset.day] = subject;
    });
    periods.push({
      time: row.querySelector(".timetableTime")?.value.trim() || "",
      subjects
    });
  });

  const timetable = readTimetable();
  if (!periods.length) {
    defaultTimetablePeriods.forEach((time) => periods.push({ time, subjects: {} }));
  }
  periods.push({ time: "", subjects: {} });
  timetable[select.value] = { periods, holidays };
  saveTimetable(timetable);
  renderTimetable();
}

function refreshClassOptions() {
  const classes = readClasses();
  const studentSelect = document.querySelector("#studentClassSelect");
  const filterSelect = document.querySelector("#studentClassFilter");
  const attendanceClass = document.querySelector("#attendanceClassFilter");
  const dashboardClass = document.querySelector("#dashboardClassFilter");

  [studentSelect, filterSelect, attendanceClass, dashboardClass].forEach((select) => {
    if (!select) return;
    const current = select.value;
    const allOption = select === studentSelect
      ? '<option value="">اختر الشعبة</option>'
      : '<option value="all">كل الشعب</option>';
    select.innerHTML = allOption + classes.map((item) =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.grade)} - شعبة ${escapeHtml(item.name)}</option>`
    ).join("");
    if ([...select.options].some((option) => option.value === current)) select.value = current;
  });
}

function renderTeachers() {
  const section = document.querySelector("#staff");
  if (!section) return;

  section.innerHTML = `
    <div class="ph"><h2>قائمة المعلمين</h2><p>بيانات المعلمين ومربي الشعب</p></div>
    <div class="card">
      <h3>إضافة معلم</h3>
      <form id="addTeacherForm" class="studentForm">
        <input name="name" placeholder="اسم المعلم" required>
        <input name="idNumber" placeholder="رقم الهوية" inputmode="numeric">
        <input name="transferNumber" placeholder="رقم التحويل / الحساب">
        <input name="salary" type="number" min="0" step="0.01" placeholder="الراتب">
        <button class="btn" type="submit">إضافة المعلم</button>
      </form>
    </div>
    <div class="studentActions"><input id="teacherSearch" placeholder="ابحث باسم المعلم أو رقم الهوية أو التحويل"></div>
    <p id="teachersResult" class="note"></p>
    <div class="card tw">
      <table id="teachersTable">
        <thead><tr><th>اسم المعلم</th><th>رقم الهوية</th><th>رقم التحويل / الحساب</th><th>الراتب</th><th></th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
    `;

  const tbody = section.querySelector("#teachersTable tbody");
  const searchInput = section.querySelector("#teacherSearch");
  const result = section.querySelector("#teachersResult");
  const renderTeacherRows = () => {
    const search = normalizeHeader(searchInput.value);
    const teachers = readTeachers().filter((teacher) =>
      !search ||
      normalizeHeader(teacher.name).includes(search) ||
      normalizeHeader(teacher.idNumber).includes(search) ||
      normalizeHeader(teacher.transferNumber).includes(search)
    );
    tbody.innerHTML = teachers.length
      ? teachers.map((teacher) => `
        <tr>
          <td>${escapeHtml(teacher.name)}</td>
          <td>${escapeHtml(teacher.idNumber || "-")}</td>
          <td>${escapeHtml(teacher.transferNumber || "-")}</td>
          <td>${escapeHtml(teacher.salary !== "" && teacher.salary != null ? `${teacher.salary} ₪` : "-")}</td>
          <td><button class="btn sm deleteTeacher" type="button" data-id="${escapeHtml(teacher.id)}">حذف</button></td>
        </tr>`).join("")
      : `<tr><td colspan="5" class="emptyRow">${search ? "لا توجد نتائج مطابقة." : "لا يوجد معلمون مسجلون بعد."}</td></tr>`;
    result.textContent = `${teachers.length} معلم`;
    section.querySelectorAll(".deleteTeacher").forEach((button) => {
      button.addEventListener("click", () => {
        const teacherId = button.dataset.id;
        if (readClasses().some((item) => item.advisorId === teacherId)) {
          alert("لا يمكن حذف هذا المعلم لأنه مربي شعبة. غيّر مربي الشعبة أولًا.");
          return;
        }
        if (!confirm("هل تريد حذف بيانات هذا المعلم؟")) return;
        saveTeachers(readTeachers().filter((teacher) => teacher.id !== teacherId));
        renderTeachers();
        refreshTeacherOptions();
      });
    });
  };
  searchInput.addEventListener("input", renderTeacherRows);
  renderTeacherRows();

  section.querySelector("#addTeacherForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const idNumber = String(data.get("idNumber") || "").trim();
    const transferNumber = String(data.get("transferNumber") || "").trim();
    const salary = String(data.get("salary") || "").trim();
    if (!name) return;
    if (salary && (!Number.isFinite(Number(salary)) || Number(salary) < 0)) {
      alert("أدخل راتبًا صحيحًا يساوي صفرًا أو أكثر.");
      return;
    }

    const savedTeachers = readTeachers();
    if (idNumber && savedTeachers.some((teacher) => teacher.idNumber === idNumber)) {
      alert("رقم الهوية مسجل لمعلم آخر.");
      return;
    }

    savedTeachers.push({
      id: createRecordId(),
      name,
      idNumber,
      transferNumber,
      salary
    });
    saveTeachers(savedTeachers);
    renderTeachers();
    refreshTeacherOptions();
  });
}

function renderClasses() {
  const container = document.querySelector("#classesGrid");
  if (!container) return;

  const classes = readClasses();
  const students = readStudents();
  const teachers = readTeachers();
  container.innerHTML = classes.length
    ? classes.map((item) => {
        const count = students.filter((student) => student.classId === item.id).length;
        const advisor = teachers.find((teacher) => teacher.id === item.advisorId)?.name || item.advisor || "غير محدد";
        return `<div class="card classCard">
          <div class="classCardTop"><h4>${escapeHtml(item.grade)} - شعبة ${escapeHtml(item.name)}</h4><button class="btn sm deleteClass" type="button" data-id="${escapeHtml(item.id)}">حذف</button></div>
          <p><strong>${count}</strong> طالب</p>
          <p>مربي الشعبة: ${escapeHtml(advisor)}</p>
          <p>السعة: ${escapeHtml(item.capacity || "غير محددة")}</p>
          <button class="btn sm viewClassStudents" type="button" data-id="${escapeHtml(item.id)}">عرض طلاب الشعبة</button>
        </div>`;
      }).join("")
    : `<div class="card emptyCard">لا توجد شعب بعد. أنشئ شعبة من النموذج أعلاه.</div>`;

  document.querySelectorAll(".deleteClass").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.id;
      if (!confirm("هل تريد حذف هذه الشعبة؟ لن يحذف حذف الشعبة بيانات الطلاب.")) return;
      saveClasses(readClasses().filter((item) => item.id !== id));
      const timetable = readTimetable();
      delete timetable[id];
      saveTimetable(timetable);
      const students = readStudents().map((student) =>
        student.classId === id ? { ...student, classId: "", section: "", grade: "" } : student
      );
      saveStudents(students);
      refreshClassOptions();
      refreshTimetableOptions();
      renderClasses();
      renderStudents();
    });
  });

  document.querySelectorAll(".viewClassStudents").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = document.querySelector("#studentClassFilter");
      if (filter) {
        filter.value = button.dataset.id;
        renderStudents();
      }
      location.hash = "#students";
    });
  });
}

function addClass(form) {
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const grade = String(data.get("grade") || "").trim();
  if (!name || !grade) return;

  const advisorId = String(data.get("advisorId") || "").trim();
  const advisorTeacher = readTeachers().find((teacher) => teacher.id === advisorId);
  if (advisorId && !advisorTeacher) {
    alert("المعلم المختار غير موجود. حدّث القائمة واختر معلمًا مسجلًا.");
    refreshTeacherOptions();
    return;
  }

  const classes = readClasses();
  classes.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    grade,
    advisorId,
    advisor: advisorTeacher?.name || "",
    capacity: String(data.get("capacity") || "").trim()
  });
  saveClasses(classes);
  form.reset();
  refreshClassOptions();
  refreshTimetableOptions();
  refreshTeacherOptions();
  renderClasses();
}

function renderStudents() {
  const tbody = document.querySelector("#studentsTable tbody");
  const result = document.querySelector("#studentsResult");
  if (!tbody) return;

  ensureMonthlyFeeRecords();
  const search = normalizeHeader(document.querySelector("#studentSearch")?.value);
  const grade = document.querySelector("#studentGradeFilter")?.value || "all";
  const classId = document.querySelector("#studentClassFilter")?.value || "all";

  const students = readStudents().filter((student) =>
    (!search ||
      normalizeHeader(student.name).includes(search) ||
      normalizeHeader(student.phone).includes(search)) &&
    (grade === "all" || student.grade === grade) &&
    (classId === "all" || student.classId === classId)
  );

  tbody.innerHTML = students.length
    ? students.map((student) => `
        <tr>
          <td>${escapeHtml(student.name)}</td>
          <td>${escapeHtml(student.grade)}</td>
          <td>${escapeHtml(student.section)}</td>
          <td>${escapeHtml(student.guardianName || "-")}</td>
          <td dir="ltr">${escapeHtml(student.phone)}</td>
          <td>${escapeHtml(student.annualFee ? `${student.annualFee} ₪ سنويًا` : student.fees || "-")}</td>
          <td>${escapeHtml(student.absences || "0")}</td>
          <td><button class="lnk viewStudent" type="button" data-id="${escapeHtml(student.id)}">عرض</button> <button class="btn sm deleteStudent" type="button" data-id="${escapeHtml(student.id)}">حذف</button></td>
        </tr>`).join("")
    : `<tr><td colspan="8" class="emptyRow">لا توجد بيانات طلاب بعد. أضف طالبًا أو استورد ملف Excel.</td></tr>`;

  if (result) result.textContent = `${students.length} طالب`;
  renderDashboard();
  renderFees();
  document.querySelectorAll(".deleteStudent").forEach((button) => {
    button.addEventListener("click", () => {
      const remaining = readStudents().filter((student) => student.id !== button.dataset.id);
      saveStudents(remaining);
      renderStudents();
    });
  });
  bindStudentViewButtons();
}

function addStudent(form) {
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  if (!name) return;

  const classId = String(data.get("classId") || "").trim();
  const selectedClass = readClasses().find((item) => item.id === classId);

  const students = readStudents();
  students.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    classId,
    grade: selectedClass?.grade || "",
    section: selectedClass?.name || "",
    guardianName: String(data.get("guardianName") || "").trim(),
    phone: String(data.get("phone") || "").trim(),
    annualFee: String(data.get("annualFee") || "").trim(),
    fees: String(data.get("fees") || "").trim(),
    notes: "",
    absences: "0"
  });
  saveStudents(students);
  form.reset();
  renderStudents();
}

async function importStudents(file) {
  if (!window.XLSX) {
    renderImportMessage("تعذر تحميل قارئ Excel. تحقق من الاتصال بالإنترنت ثم حاول مرة أخرى.", true);
    return;
  }

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      renderImportMessage("الملف لا يحتوي على أوراق بيانات.", true);
      return;
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
    if (!rows.length) {
      renderImportMessage("لم أجد صفوف بيانات في الورقة الأولى من الملف.", true);
      return;
    }

    const classes = readClasses();
    const existingStudents = readStudents();
    const seen = new Set(existingStudents.map(studentIdentity));
    let duplicateCount = 0;
    pendingStudentImport = rows.map((row) => {
      const grade = getValue(row, "grade");
      const section = getValue(row, "section");
      const matchedClass = classes.find((item) =>
        normalizeHeader(item.grade) === normalizeHeader(grade) &&
        normalizeHeader(item.name) === normalizeHeader(section)
      );
      return {
        id: createRecordId(),
        name: getValue(row, "name"),
        classId: matchedClass?.id || "",
        grade,
        section,
        guardianName: getValue(row, "guardianName"),
        phone: getValue(row, "phone"),
        annualFee: getValue(row, "annualFee"),
        fees: getValue(row, "fees"),
        notes: getValue(row, "notes"),
        absences: getValue(row, "absences") || "0"
      };
    }).filter((student) => {
      if (!student.name) return false;
      const identity = studentIdentity(student);
      if (seen.has(identity)) {
        duplicateCount += 1;
        return false;
      }
      seen.add(identity);
      return true;
    });

    if (!pendingStudentImport.length) {
      renderImportMessage(`لم أجد طلابًا جددًا بأسماء واضحة. تم تجاوز ${duplicateCount} سجل مكرر. تأكد أن الملف يحتوي عمود اسم الطالب.`, true);
      return;
    }
    renderStudentImportPreview(file.name, rows.length, duplicateCount);
  } catch (error) {
    console.error("Failed to read student spreadsheet:", error);
    renderImportMessage("تعذرت قراءة الملف. تأكد أنه Excel أو CSV صالح وغير محمي بكلمة مرور.", true);
  }
}

function createRecordId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function studentIdentity(student) {
  return [
    normalizeHeader(student.name),
    normalizeHeader(student.grade),
    normalizeHeader(student.section)
  ].join("|");
}

function renderImportMessage(message, isError) {
  const preview = document.querySelector("#studentImportPreview");
  if (!preview) {
    alert(message);
    return;
  }
  preview.hidden = false;
  preview.innerHTML = `<p class="${isError ? "importError" : "importSuccess"}">${escapeHtml(message)}</p>`;
}

function renderStudentImportPreview(fileName, sourceCount, duplicateCount) {
  const preview = document.querySelector("#studentImportPreview");
  if (!preview) return;

  const sample = pendingStudentImport.slice(0, 8);
  preview.hidden = false;
  preview.innerHTML = `
    <div class="importPreviewHeader">
      <div>
        <h3>مراجعة الملف قبل الحفظ</h3>
        <p>${escapeHtml(fileName)} · قرأت ${sourceCount} صف · ${pendingStudentImport.length} طالب جديد</p>
        <p>${duplicateCount ? `تم استبعاد ${duplicateCount} سجل مكرر. ` : ""}المعالجة محلية على جهازك.</p>
      </div>
      <div class="importPreviewActions">
        <button id="confirmStudentImport" class="btn" type="button">حفظ ${pendingStudentImport.length} طالب</button>
        <button id="cancelStudentImport" class="btn alt" type="button">إلغاء</button>
      </div>
    </div>
    <div class="tw">
      <table>
        <thead><tr><th>اسم الطالب</th><th>الصف</th><th>الشعبة</th><th>ولي الأمر</th><th>جوال ولي الأمر</th><th>الرسوم السنوية</th></tr></thead>
        <tbody>${sample.map((student) => `<tr>
          <td>${escapeHtml(student.name)}</td>
          <td>${escapeHtml(student.grade || "-")}</td>
          <td>${escapeHtml(student.section || "-")}</td>
          <td>${escapeHtml(student.guardianName || "-")}</td>
          <td dir="ltr">${escapeHtml(student.phone || "-")}</td>
          <td>${escapeHtml(student.annualFee ? `${student.annualFee} ₪` : "-")}</td>
        </tr>`).join("")}</tbody>
      </table>
    </div>
    ${pendingStudentImport.length > sample.length ? `<p class="note">المعاينة تعرض أول ${sample.length} صفوف فقط.</p>` : ""}`;

  document.querySelector("#confirmStudentImport")?.addEventListener("click", () => {
    try {
      const currentStudents = readStudents();
      const seen = new Set(currentStudents.map(studentIdentity));
      const newStudents = pendingStudentImport.filter((student) => {
        const identity = studentIdentity(student);
        if (seen.has(identity)) return false;
        seen.add(identity);
        return true;
      });
      if (!newStudents.length) {
        pendingStudentImport = [];
        renderImportMessage("لم يتم الحفظ لأن كل الطلاب موجودون مسبقًا.", false);
        return;
      }
      saveStudents([...currentStudents, ...newStudents]);
      pendingStudentImport = [];
      renderStudents();
      const input = document.querySelector("#importStudents");
      if (input) input.value = "";
      renderImportMessage(`تم حفظ ${newStudents.length} طالب بنجاح.`, false);
    } catch (error) {
      console.error("Failed to save imported students:", error);
      renderImportMessage("تعذر حفظ البيانات في المتصفح. تأكد من توفر مساحة التخزين وأعد المحاولة.", true);
    }
  });

  document.querySelector("#cancelStudentImport")?.addEventListener("click", () => {
    pendingStudentImport = [];
    preview.hidden = true;
    preview.innerHTML = "";
    const input = document.querySelector("#importStudents");
    if (input) input.value = "";
  });
}

function exportStudents() {
  const students = readStudents();
  if (!students.length) {
    alert("لا توجد بيانات للطالب لتصديرها.");
    return;
  }

  if (!window.XLSX) {
    const header = ["الاسم", "الصف", "الشعبة", "ولي الأمر", "جوال ولي الأمر", "الرسوم السنوية", "حالة الرسوم", "الغيابات", "ملاحظات"];
    const rows = students.map((student) => [student.name, student.grade, student.section, student.guardianName, student.phone, student.annualFee, student.fees, student.absences, student.notes]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students.csv";
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  const sheet = XLSX.utils.json_to_sheet(students.map((student) => ({
    الاسم: student.name,
    الصف: student.grade,
    الشعبة: student.section,
    "ولي الأمر": student.guardianName,
    "جوال ولي الأمر": student.phone,
    "الرسوم السنوية": student.annualFee,
    "حالة الرسوم": student.fees,
    الغيابات: student.absences,
    ملاحظات: student.notes
  })));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "الطلاب");
  XLSX.writeFile(workbook, "students.xlsx");
}

function renderAttendance() {
  const tbody = document.querySelector("#attendanceTable tbody");
  const classSelect = document.querySelector("#attendanceClassFilter");
  if (!tbody || !classSelect) return;

  const students = readStudents().filter((student) =>
    classSelect.value === "all" || !classSelect.value || student.classId === classSelect.value
  );

  tbody.innerHTML = students.length
    ? students.map((student, index) => `
        <tr data-student-id="${escapeHtml(student.id)}">
          <td>${index + 1}</td>
          <td>${escapeHtml(student.name)}</td>
          <td>
            <label class="r"><input type="radio" name="attendance-${escapeHtml(student.id)}" value="حاضر" checked> حاضر</label>
            <label class="r"><input type="radio" name="attendance-${escapeHtml(student.id)}" value="غائب"> غائب</label>
            <label class="r"><input type="radio" name="attendance-${escapeHtml(student.id)}" value="متأخر"> متأخر</label>
          </td>
        </tr>`).join("")
    : `<tr><td colspan="3" class="emptyRow">اختر شعبة تحتوي على طلاب مسجلين.</td></tr>`;
}

function printDailyAbsenceReport(date, attendanceRecords) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    alert("تم حفظ الحضور، لكن تعذر فتح تقرير PDF. اسمح بالنوافذ المنبثقة ثم احفظ الحضور مرة أخرى.");
    return;
  }

  const students = readStudents();
  const rows = Object.entries(attendanceRecords)
    .filter(([, status]) => status === "غائب" || status === "متأخر")
    .map(([studentId, status], index) => {
      const student = students.find((item) => item.id === studentId);
      if (!student) return "";
      return `<tr><td>${index + 1}</td><td>${escapeHtml(student.name)}</td><td>${escapeHtml(student.grade || "-")} - ${escapeHtml(student.section || "-")}</td><td>${escapeHtml(status)}</td></tr>`;
    })
    .filter(Boolean)
    .join("");
  const absentCount = Object.values(attendanceRecords).filter((status) => status === "غائب").length;
  const lateCount = Object.values(attendanceRecords).filter((status) => status === "متأخر").length;

  printWindow.document.write(`<!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8">
    <title>تقرير الغياب والتأخر - ${escapeHtml(date)}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
      @page { size: A4 portrait; margin: 16mm; }
      body { font-family: "Cairo", Tahoma, Arial, sans-serif; color: #1d2a3d; padding: 12px; }
      h1 { color: #12305c; text-align: center; margin-bottom: 4px; }
      .school, .date { text-align: center; }
      .school { color: #64748b; }
      .summary { display: flex; justify-content: center; gap: 28px; margin: 22px 0; font-weight: 700; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #12305c; color: white; }
      th, td { border: 1px solid #ccd5e3; padding: 9px 11px; text-align: right; }
      .empty { text-align: center; padding: 24px; background: #f3f6fb; }
      @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    </style>
  </head>
  <body>
    <div class="school">مدرسة الوائل</div>
    <h1>تقرير الغياب والتأخر اليومي</h1>
    <p class="date">التاريخ: ${escapeHtml(date)}</p>
    <div class="summary"><span>غياب: ${absentCount}</span><span>تأخر: ${lateCount}</span><span>المجموع: ${absentCount + lateCount}</span></div>
    <table>
      <thead><tr><th>#</th><th>اسم الطالب</th><th>الصف والشعبة</th><th>الحالة</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="empty">لا يوجد غياب أو تأخر مسجل لهذا اليوم.</td></tr>`}</tbody>
    </table>
  </body>
  </html>`);
  printWindow.document.close();
  printWindow.focus();
  if (printWindow.document.fonts) {
    printWindow.document.fonts.ready.then(() => printWindow.print());
  } else {
    setTimeout(() => printWindow.print(), 300);
  }
}

function renderDashboard() {
  const students = readStudents();
  const classes = readClasses();
  const total = document.querySelector("#dashboardStudentCount");
  const classCount = document.querySelector("#dashboardClassCount");
  const tbody = document.querySelector("#dashboardStudentsTable tbody");
  const result = document.querySelector("#dashboardStudentsResult");
  const search = normalizeHeader(document.querySelector("#dashboardStudentSearch")?.value);
  const grade = document.querySelector("#dashboardGradeFilter")?.value || "all";
  const classId = document.querySelector("#dashboardClassFilter")?.value || "all";

  if (total) total.textContent = String(students.length);
  if (classCount) classCount.textContent = `${classes.length} شعب`;
  const filteredStudents = students.filter((student) =>
    (!search ||
      normalizeHeader(student.name).includes(search) ||
      normalizeHeader(student.phone).includes(search)) &&
    (grade === "all" || student.grade === grade) &&
    (classId === "all" || student.classId === classId)
  );
  if (result) result.textContent = `${filteredStudents.length} من ${students.length} طالب`;

  if (tbody) {
    tbody.innerHTML = filteredStudents.length
      ? filteredStudents.map((student) => `
          <tr>
            <td>${escapeHtml(student.name)}</td>
            <td>${escapeHtml(student.grade || "-")}</td>
            <td>${escapeHtml(student.section || "-")}</td>
            <td dir="ltr">${escapeHtml(student.phone || "-")}</td>
            <td>${escapeHtml(student.annualFee ? `${student.annualFee} ₪ سنويًا` : student.fees || "-")}</td>
            <td><button class="lnk viewStudent" type="button" data-id="${escapeHtml(student.id)}">عرض</button></td>
          </tr>`).join("")
      : `<tr><td colspan="6" class="emptyRow">لا يوجد طلاب مسجلون حاليًا.</td></tr>`;
  }
  bindStudentViewButtons();
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function ensureMonthlyFeeRecords() {
  const students = readStudents();
  if (!students.length) return;

  const currentMonth = getCurrentMonthKey();
  const paymentsByStudent = readPayments();
  let paymentsChanged = false;

  students.forEach((student) => {
    const payments = paymentsByStudent[student.id] || [];
    const currentPayment = payments.find((item) => item.month === currentMonth);
    if (currentPayment) {
      if (Number(currentPayment.due) !== MONTHLY_FEE) {
        currentPayment.due = String(MONTHLY_FEE);
        paymentsChanged = true;
      }
      return;
    }

    payments.push({ month: currentMonth, due: String(MONTHLY_FEE), paid: "0" });
    paymentsByStudent[student.id] = payments;
    paymentsChanged = true;
  });

  if (paymentsChanged) savePayments(paymentsByStudent);

  const updatedStudents = students.map((student) => {
    const payments = paymentsByStudent[student.id] || [];
    const totalDue = payments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
    const totalPaid = payments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
    const status = totalDue <= totalPaid ? "مسدد" : totalPaid > 0 ? "جزئي" : "متأخر";
    return student.fees === status ? student : { ...student, fees: status };
  });

  if (updatedStudents.some((student, index) => student !== students[index])) {
    saveStudents(updatedStudents);
  }
}

function renderFees() {
  const tbody = document.querySelector("#feesTable tbody");
  if (!tbody) return;

  ensureMonthlyFeeRecords();
  const query = normalizeHeader(document.querySelector("#feesSearch")?.value);
  const paymentsByStudent = readPayments();
  const currentMonth = getCurrentMonthKey();
  const allStudents = readStudents().map((student) => {
    const payments = paymentsByStudent[student.id] || [];
    const due = payments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
    const paid = payments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
    const remaining = Math.max(0, due - paid);
    const currentPayment = payments.find((item) => item.month === currentMonth);
    const currentPaid = Number(currentPayment?.paid) || 0;
    const currentRemaining = Math.max(0, MONTHLY_FEE - currentPaid);
    const hasUnpaidStatus = ["متأخر", "جزئي"].includes(student.fees);
    const hasBalance = payments.length ? remaining > 0 : hasUnpaidStatus;
    const status = payments.length
      ? (remaining > 0 ? (paid > 0 ? "جزئي" : "متأخر") : "مسدد")
      : (student.fees || "غير مسجل");

    return {
      ...student,
      paid: payments.length ? paid : null,
      remaining: payments.length
        ? remaining
        : student.fees === "متأخر" && Number(student.annualFee) > 0
          ? Number(student.annualFee)
          : student.fees === "مسدد"
            ? 0
            : null,
      currentPaid,
      currentRemaining,
      status,
      hasBalance
    };
  });

  const debtors = allStudents.filter((student) => student.hasBalance);
  const students = allStudents.filter((student) =>
    (!query ||
      normalizeHeader(student.name).includes(query) ||
      normalizeHeader(student.phone).includes(query))
  ).sort((first, second) =>
    Number(second.hasBalance) - Number(first.hasBalance) ||
    first.name.localeCompare(second.name, "ar")
  );

  const count = document.querySelector("#feesDebtorCount");
  const total = document.querySelector("#feesOutstandingTotal");
  const result = document.querySelector("#feesResultCount");
  const monthLabel = document.querySelector("#feesMonthLabel");
  if (count) count.textContent = String(debtors.length);
  if (result) result.textContent = `عرض ${students.length} من ${allStudents.length} طالب · المستحق عليهم في الأعلى`;
  if (monthLabel) monthLabel.textContent = currentMonth;
  if (total) {
    const knownBalances = debtors.reduce((sum, student) => sum + (student.remaining || 0), 0);
    const hasUnknownBalance = debtors.some((student) => student.remaining === null);
    total.textContent = `${knownBalances.toLocaleString("ar")} ₪${hasUnknownBalance ? " + مبالغ غير محددة" : ""}`;
  }

  tbody.innerHTML = students.length
    ? students.map((student) => `
        <tr>
          <td>${escapeHtml(student.name)}</td>
          <td>${escapeHtml(student.grade || "-")} - ${escapeHtml(student.section || "-")}</td>
          <td>${MONTHLY_FEE} ₪</td>
          <td>${student.currentPaid.toLocaleString("ar")} ₪</td>
          <td>${student.currentRemaining.toLocaleString("ar")} ₪</td>
          <td>${student.remaining === null ? "غير محدد" : `${student.remaining.toLocaleString("ar")} ₪`}</td>
          <td><span class="b ${student.status === "مسدد" ? "ok" : student.status === "متأخر" ? "bad" : "warn"}">${escapeHtml(student.status)}</span></td>
          <td><button class="btn sm collectMonthlyFee" type="button" data-id="${escapeHtml(student.id)}"${student.currentRemaining === 0 ? " disabled" : ""}>${student.currentRemaining === 0 ? "مسدد هذا الشهر" : student.currentPaid > 0 ? "إضافة دفعة" : "تسجيل السداد"}</button> <button class="lnk viewStudent" type="button" data-id="${escapeHtml(student.id)}">ملف الطالب</button></td>
        </tr>`).join("")
    : `<tr><td colspan="8" class="emptyRow">${allStudents.length ? "لا توجد نتائج مطابقة للبحث." : "لا يوجد طلاب مسجلون بعد."}</td></tr>`;

  bindMonthlyFeeButtons();
  bindStudentViewButtons();
}

function bindMonthlyFeeButtons() {
  document.querySelectorAll(".collectMonthlyFee").forEach((button) => {
    button.addEventListener("click", () => {
      const studentId = button.dataset.id;
      const currentMonth = getCurrentMonthKey();
      const paymentsByStudent = readPayments();
      const payments = paymentsByStudent[studentId] || [];
      const currentPayment = payments.find((item) => item.month === currentMonth);
      const alreadyPaid = Number(currentPayment?.paid) || 0;
      const remaining = Math.max(0, MONTHLY_FEE - alreadyPaid);
      if (remaining === 0) return;

      const enteredAmount = window.prompt(
        `المتبقي من رسوم هذا الشهر ${remaining} شيكل. أدخل المبلغ المدفوع:`,
        String(remaining)
      );
      if (enteredAmount === null) return;

      const amount = Number(enteredAmount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
        alert(`أدخل مبلغًا أكبر من صفر ولا يتجاوز ${remaining} شيكل.`);
        return;
      }

      if (currentPayment) currentPayment.paid = String(alreadyPaid + amount);
      else payments.push({ month: currentMonth, due: String(MONTHLY_FEE), paid: String(amount) });
      paymentsByStudent[studentId] = payments;
      savePayments(paymentsByStudent);
      renderStudents();
      renderStudentProfile(studentId);
      alert(`تم تسجيل دفعة ${amount} شيكل للطالب.`);
    });
  });
}

function bindStudentViewButtons() {
  document.querySelectorAll(".viewStudent").forEach((button) => {
    button.addEventListener("click", () => {
      sessionStorage.setItem("selectedStudentId", button.dataset.id);
      location.hash = "#student";
      renderStudentProfile(button.dataset.id);
    });
  });
}

function getStudentAbsenceCount(studentId) {
  const attendance = readAttendance();
  return Object.values(attendance).reduce((total, records) =>
    total + (records[studentId] === "غائب" ? 1 : 0), 0);
}

function renderStudentProfile(studentId) {
  const container = document.querySelector("#studentProfile");
  if (!container) return;

  const student = readStudents().find((item) => item.id === studentId);
  if (!student) {
    container.innerHTML = `<div class="card emptyRow">لم يتم العثور على الطالب.</div>`;
    return;
  }

  const absenceCount = getStudentAbsenceCount(studentId);
  const grades = readGrades()[studentId] || [];
  const average = grades.length
    ? grades.reduce((sum, item) => {
        const value = Number(item.grade) || 0;
        const maximum = Number(item.maximum) || 100;
        return sum + (value / maximum * 100);
      }, 0) / grades.length
    : 0;
  const phone = String(student.phone || "").replace(/[^\d]/g, "");
  const whatsappNumber = phone
    ? (phone.startsWith("972") ? phone : `972${phone.replace(/^0/, "")}`)
    : "";
  const payments = readPayments()[studentId] || [];
  const paidTotal = payments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
  const dueTotal = payments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
  const remainingTotal = Math.max(0, dueTotal - paidTotal);
  const currentMonth = getCurrentMonthKey();
  const currentPayment = payments.find((item) => item.month === currentMonth);

  container.innerHTML = `
    <div class="profileHeader">
      <div><h2>${escapeHtml(student.name)}</h2><p>${escapeHtml(student.grade || "-")} - شعبة ${escapeHtml(student.section || "-")} · ولي الأمر: ${escapeHtml(student.guardianName || "-")}</p></div>
      <button class="btn wa" id="openWhatsappTools" type="button"${whatsappNumber ? "" : " disabled"}>مراسلة ولي الأمر واتساب</button>
    </div>
    <div class="card whatsappCard" id="whatsappTools" hidden>
      <h3>رسالة ولي الأمر</h3>
      <div class="studentForm">
        <select id="whatsappTemplate">
          <option value="general">رسالة عامة</option>
          <option value="absence">إشعار غياب</option>
          <option value="late">إشعار تأخر</option>
          <option value="grades">إشعار الدرجات</option>
          <option value="fees">تذكير بالرسوم</option>
          <option value="behavior">ملاحظة سلوكية</option>
          <option value="custom">رسالة خاصة</option>
        </select>
        <textarea id="whatsappMessage" rows="4" placeholder="اكتب الرسالة أو اختر قالبًا جاهزًا"></textarea>
        <button class="btn wa" id="sendWhatsappMessage" type="button">فتح واتساب وإرسال الرسالة</button>
      </div>
    </div>
    <div class="grid4">
      <div class="kpi"><small>عدد الغيابات</small><b>${absenceCount}</b><em>مرات الغياب المسجلة</em></div>
      <div class="kpi"><small>حالة الرسوم</small><b>${escapeHtml(student.fees || "-")}</b><em>حالة القسط</em></div>
      <div class="kpi"><small>الرسوم السنوية</small><b>${escapeHtml(student.annualFee ? `${student.annualFee} ₪` : "-")}</b><em>المبلغ السنوي</em></div>
      <div class="kpi"><small>عدد الدرجات</small><b>${grades.length}</b><em>تقييم مسجل</em></div>
      <div class="kpi"><small>المعدل العام</small><b>${grades.length ? `${average.toFixed(1)}%` : "-"}</b><em>من الدرجات المسجلة</em></div>
      <div class="kpi"><small>هاتف ولي الأمر</small><b class="phoneValue" dir="ltr">${escapeHtml(student.phone || "-")}</b></div>
    </div>
    <div class="certificateActions">
      <button class="btn" id="printStudentCertificate" type="button"${grades.length ? "" : " disabled"}>إنشاء شهادة الدرجات</button>
      ${grades.length ? "" : `<span class="note">أضف درجة واحدة على الأقل لإنشاء الشهادة.</span>`}
    </div>
    <div class="card paymentCard">
      <div class="dashboardStudentsHeader">
        <h3>الرسوم والدفع الشهري</h3>
        ${payments.length ? `<span class="paymentBadge ${remainingTotal > 0 ? "warn" : "ok"}">المتبقي: ${remainingTotal.toLocaleString("ar")} ₪</span>` : ""}
      </div>
      <form id="addStudentPaymentForm" class="paymentForm">
        <label>شهر الدفع<input name="month" type="month" value="${escapeHtml(currentPayment?.month || currentMonth)}" required></label>
        <label>المبلغ المستحق<input name="due" type="number" min="0" step="0.01" value="${escapeHtml(currentPayment?.due || "")}" required></label>
        <label>المبلغ المدفوع<input name="paid" type="number" min="0" step="0.01" value="${escapeHtml(currentPayment?.paid || "")}" required></label>
        <button class="btn" type="submit">حفظ دفعة الشهر</button>
      </form>
      <div class="tw">
        <table>
          <thead><tr><th>الشهر</th><th>المستحق</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            ${payments.length ? [...payments].sort((a, b) => b.month.localeCompare(a.month)).map((item) => {
              const remaining = Math.max(0, (Number(item.due) || 0) - (Number(item.paid) || 0));
              const status = remaining === 0 ? "مسدد" : (Number(item.paid) || 0) > 0 ? "جزئي" : "متأخر";
              const statusClass = remaining === 0 ? "ok" : status === "جزئي" ? "warn" : "bad";
              return `<tr><td dir="ltr">${escapeHtml(item.month)}</td><td>${escapeHtml(item.due)} ₪</td><td>${escapeHtml(item.paid)} ₪</td><td>${remaining} ₪</td><td><span class="b ${statusClass}">${status}</span></td><td><button class="btn sm deletePayment" type="button" data-month="${escapeHtml(item.month)}">حذف</button></td></tr>`;
            }).join("") : `<tr><td colspan="6" class="emptyRow">لا توجد دفعات مسجلة لهذا الطالب.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
    <div class="two">
      <div class="card">
        <h3>الدرجات</h3>
        <form id="addStudentGradeForm" class="studentForm">
          <select name="subject" required>
            <option value="">اختر المادة</option>
            <option>عربي</option>
            <option>رياضيات</option>
            <option>علوم</option>
            <option>أنجليزي</option>
            <option>دين</option>
          </select>
          <input name="grade" type="number" min="0" max="100" step="0.5" placeholder="الدرجة" required>
          <input name="maximum" type="number" min="0.5" step="0.5" placeholder="من" value="100" required>
          <button class="btn" type="submit">إضافة درجة</button>
        </form>
        <div class="tw"><table><thead><tr><th>المادة</th><th>الدرجة</th><th>من</th><th>إجراءات</th></tr></thead><tbody>
          ${grades.length ? grades.map((item, index) => `<tr><td>${escapeHtml(item.subject)}</td><td>${escapeHtml(item.grade)}</td><td>${escapeHtml(item.maximum)}</td><td><button class="lnk editGrade" type="button" data-index="${index}">تعديل</button> <button class="btn sm deleteGrade" type="button" data-index="${index}">حذف</button></td></tr>`).join("") : `<tr><td colspan="4" class="emptyRow">لا توجد درجات مسجلة.</td></tr>`}
        </tbody></table></div>
      </div>
      <div class="card">
        <h3>سجل الغياب</h3>
        ${renderStudentAbsenceList(studentId)}
      </div>
    </div>`;

  const gradeForm = document.querySelector("#addStudentGradeForm");
  const gradeInput = gradeForm?.elements.namedItem("grade");
  const maximumInput = gradeForm?.elements.namedItem("maximum");
  const updateGradeLimit = () => {
    if (gradeInput && maximumInput && Number(maximumInput.value) > 0) {
      gradeInput.max = maximumInput.value;
    }
  };
  maximumInput?.addEventListener("input", updateGradeLimit);
  updateGradeLimit();

  gradeForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = String(data.get("subject") || "").trim();
    const gradeValue = Number(data.get("grade"));
    const maximumValue = Number(data.get("maximum"));
    if (!subject) return;
    if (!Number.isFinite(gradeValue) || !Number.isFinite(maximumValue) ||
      gradeValue < 0 || maximumValue <= 0 || gradeValue > maximumValue) {
      alert("يجب أن تكون الدرجة بين صفر والدرجة القصوى المحددة في خانة «من».");
      return;
    }

    const gradesByStudent = readGrades();
    gradesByStudent[studentId] = [...(gradesByStudent[studentId] || []), {
      subject,
      grade: String(gradeValue),
      maximum: String(maximumValue)
    }];
    saveGrades(gradesByStudent);
    renderStudentProfile(studentId);
  });

  document.querySelectorAll(".editGrade").forEach((button) => {
    button.addEventListener("click", () => {
      if (!authorizeGradeChange()) return;
      const gradesByStudent = readGrades();
      const studentGrades = [...(gradesByStudent[studentId] || [])];
      const index = Number(button.dataset.index);
      const current = studentGrades[index];
      if (!current) return;

      const subject = window.prompt("اسم المادة:", current.subject);
      if (subject === null) return;
      const grade = window.prompt("الدرجة:", current.grade);
      if (grade === null) return;
      const maximum = window.prompt("درجة نهائية من:", current.maximum);
      if (maximum === null) return;
      if (!subject.trim() || grade.trim() === "" || maximum.trim() === "") {
        alert("يرجى إدخال بيانات العلامة كاملة.");
        return;
      }
      const gradeValue = Number(grade);
      const maximumValue = Number(maximum);
      if (!Number.isFinite(gradeValue) || !Number.isFinite(maximumValue) ||
        gradeValue < 0 || maximumValue <= 0 || gradeValue > maximumValue) {
        alert("يجب أن تكون الدرجة بين صفر والدرجة القصوى المحددة في خانة «من».");
        return;
      }

      studentGrades[index] = {
        subject: subject.trim(),
        grade: String(gradeValue),
        maximum: String(maximumValue)
      };
      gradesByStudent[studentId] = studentGrades;
      saveGrades(gradesByStudent);
      renderStudentProfile(studentId);
    });
  });

  document.querySelectorAll(".deleteGrade").forEach((button) => {
    button.addEventListener("click", () => {
      if (!authorizeGradeChange()) return;
      if (!confirm("هل تريد حذف هذه العلامة؟")) return;
      const gradesByStudent = readGrades();
      const index = Number(button.dataset.index);
      const studentGrades = [...(gradesByStudent[studentId] || [])];
      studentGrades.splice(index, 1);
      if (studentGrades.length) gradesByStudent[studentId] = studentGrades;
      else delete gradesByStudent[studentId];
      saveGrades(gradesByStudent);
      renderStudentProfile(studentId);
    });
  });

  document.querySelector("#addStudentPaymentForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const month = String(data.get("month") || "").trim();
    const due = Number(data.get("due") || 0);
    const paid = Number(data.get("paid") || 0);
    if (!month || due < 0 || paid < 0) return;

    const paymentsByStudent = readPayments();
    const studentPayments = (paymentsByStudent[studentId] || []).filter((item) => item.month !== month);
    studentPayments.push({ month, due: due.toString(), paid: paid.toString() });
    paymentsByStudent[studentId] = studentPayments;
    savePayments(paymentsByStudent);

    const totalDue = studentPayments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
    const totalPaid = studentPayments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
    const remaining = Math.max(0, totalDue - totalPaid);
    const status = remaining === 0 ? "مسدد" : totalPaid > 0 ? "جزئي" : "متأخر";
    const students = readStudents().map((item) =>
      item.id === studentId ? { ...item, fees: status } : item
    );
    saveStudents(students);
    renderStudents();
    renderDashboard();
    renderFees();
    renderStudentProfile(studentId);
    alert(`تم حفظ دفعة شهر ${month} في القائمة.`);
  });

  document.querySelectorAll(".deletePayment").forEach((button) => {
    button.addEventListener("click", () => {
      const paymentsByStudent = readPayments();
      const remainingPayments = (paymentsByStudent[studentId] || []).filter((item) => item.month !== button.dataset.month);
      if (remainingPayments.length) paymentsByStudent[studentId] = remainingPayments;
      else delete paymentsByStudent[studentId];
      savePayments(paymentsByStudent);
      const totalDue = remainingPayments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
      const totalPaid = remainingPayments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
      const remaining = Math.max(0, totalDue - totalPaid);
      const status = remainingPayments.length
        ? (remaining === 0 ? "مسدد" : totalPaid > 0 ? "جزئي" : "متأخر")
        : "";
      saveStudents(readStudents().map((item) =>
        item.id === studentId ? { ...item, fees: status } : item
      ));
      renderStudentProfile(studentId);
      renderStudents();
      renderDashboard();
      renderFees();
    });
  });

  const whatsappTools = document.querySelector("#whatsappTools");
  document.querySelector("#openWhatsappTools")?.addEventListener("click", () => {
    if (whatsappTools) whatsappTools.hidden = !whatsappTools.hidden;
  });

  const templateSelect = document.querySelector("#whatsappTemplate");
  const messageBox = document.querySelector("#whatsappMessage");
  const setTemplateMessage = () => {
    const templates = {
      general: `السلام عليكم، نود التواصل بخصوص الطالب ${student.name} من مدرسة الوائل.`,
      absence: `السلام عليكم، نعلمكم أن الطالب ${student.name} غاب اليوم وعدد غيابه المسجل هو ${absenceCount}. مدرسة الوائل.`,
      late: `السلام عليكم، نعلمكم أن الطالب ${student.name} تأخر اليوم. نرجو الاهتمام والاستمرار في الحضور بالموعد.`,
      grades: `السلام عليكم، تم تحديث درجات الطالب ${student.name}. المعدل العام المسجل هو ${grades.length ? `${average.toFixed(1)}%` : "غير متوفر"}.`,
      fees: `السلام عليكم، نود تذكيركم بحالة رسوم الطالب ${student.name}. الحالة الحالية: ${student.fees || "غير محددة"}.`,
      behavior: `السلام عليكم، نود منكم التواصل مع إدارة المدرسة بخصوص سلوك الطالب ${student.name}.`,
      custom: ""
    };
    if (messageBox) messageBox.value = templates[templateSelect?.value] || "";
  };
  setTemplateMessage();
  templateSelect?.addEventListener("change", setTemplateMessage);
  document.querySelector("#sendWhatsappMessage")?.addEventListener("click", () => {
    const message = String(messageBox?.value || "").trim();
    if (!whatsappNumber || !message) return;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  });

  document.querySelector("#printStudentCertificate")?.addEventListener("click", () => {
    const selectedClass = readClasses().find((item) => item.id === student.classId);
    printStudentCertificate(student, grades, average, selectedClass?.advisor || "");
  });
}

function printStudentCertificate(student, grades, average, advisorName) {
  if (!grades.length) return;

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    alert("يرجى السماح بالنوافذ المنبثقة لإنشاء الشهادة.");
    return;
  }

  const gradeRows = grades.map((item) =>
    `<tr><td>${escapeHtml(item.subject)}</td><td>${escapeHtml(item.grade)}</td><td>${escapeHtml(item.maximum)}</td></tr>`
  ).join("");

  printWindow.document.write(`<!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8">
    <title>شهادة درجات - ${escapeHtml(student.name)}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
      @page { size: A4 landscape; margin: 12mm; }
      body { margin: 0; font-family: "Cairo", Tahoma, "Segoe UI", Arial, sans-serif; color: #12305c; background: #fff; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
      .certificate { min-height: 180mm; border: 10px double #b99a5b; padding: 18mm; box-sizing: border-box; text-align: center; position: relative; }
      .certificate:before { content: ""; position: absolute; inset: 7mm; border: 1px solid #d8c79d; }
      .school { font-size: 24px; font-weight: 700; }
      .year { font-size: 14px; color: #64748b; margin-top: 5px; }
      h1 { margin: 18mm 0 6mm; font-size: 38px; }
      .name { font-size: 27px; font-weight: 700; margin: 8mm 0 2mm; }
      .details { font-size: 16px; margin-bottom: 8mm; }
      table { width: 76%; margin: 0 auto; border-collapse: collapse; direction: rtl; font-size: 15px; }
      th { background: #12305c; color: #fff; }
      th, td { border: 1px solid #ccd5e3; padding: 8px 12px; }
      .average { margin-top: 8mm; font-size: 19px; font-weight: 700; }
      .signatures { display: flex; justify-content: space-around; margin-top: 18mm; font-size: 14px; }
      .signature { width: 180px; border-top: 1px solid #12305c; padding-top: 6px; }
      @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    </style>
  </head>
  <body>
    <div class="certificate">
      <div class="school">مدرسة الوائل</div>
      <div class="year">العام الدراسي 2026/2027 - الفصل الأول</div>
      <h1>شهادة الدرجات</h1>
      <div>تشهد إدارة مدرسة الوائل بأن الطالب/ة</div>
      <div class="name">${escapeHtml(student.name)}</div>
      <div class="details">${escapeHtml(student.grade || "-")} - شعبة ${escapeHtml(student.section || "-")}</div>
      <table>
        <thead><tr><th>المادة</th><th>الدرجة</th><th>من</th></tr></thead>
        <tbody>${gradeRows}</tbody>
      </table>
      <div class="average">المعدل العام: ${average.toFixed(1)}%</div>
      <div class="signatures">
        <div class="signature">${escapeHtml(advisorName || "مربي الشعبة غير محدد")}</div>
        <div class="signature">عبدالله المزيني - مدير المدرسة</div>
      </div>
    </div>
  </body>
  </html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.onload = () => printWindow.print();
}

function renderStudentAbsenceList(studentId) {
  const attendance = readAttendance();
  const absences = Object.entries(attendance)
    .filter(([, records]) => records[studentId] === "غائب")
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA));

  if (!absences.length) return `<p class="emptyRow">لا توجد غيابات مسجلة.</p>`;
  return `<ul class="absenceList">${absences.map(([date]) => `<li>${escapeHtml(date)}</li>`).join("")}</ul>`;
}

function printSchoolReport(title, subtitle, tableHeaders, tableRows) {
  const printWindow = window.open("", "_blank", "width=1000,height=700");
  if (!printWindow) {
    alert("اسمح بالنوافذ المنبثقة حتى يتمكن التقرير من فتح نافذة الطباعة.");
    return;
  }
  const headerHtml = tableHeaders.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const bodyHtml = tableRows.length
    ? tableRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${tableHeaders.length}" class="empty">لا توجد بيانات مسجلة لهذا التقرير.</td></tr>`;

  printWindow.document.write(`<!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 portrait; margin: 14mm; }
      body { font-family: Tahoma, Arial, sans-serif; color: #1d2a3d; margin: 0; padding: 12px; direction: rtl; }
      h1 { color: #12305c; text-align: center; margin: 4px 0; font-size: 22px; }
      .school,.subtitle { text-align: center; }
      .school { color: #64748b; font-weight: 700; }
      .subtitle { color: #64748b; margin-bottom: 18px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th { background: #12305c; color: #fff; }
      th,td { border: 1px solid #ccd5e3; padding: 7px 8px; text-align: right; }
      .empty { text-align: center; padding: 24px; background: #f3f6fb; }
      @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    </style>
  </head>
  <body>
    <div class="school">مدرسة الوائل</div>
    <h1>${escapeHtml(title)}</h1>
    <div class="subtitle">${escapeHtml(subtitle)}</div>
    <table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>
  </body>
  </html>`);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
}

function generateSchoolReports(reportType) {
  const students = readStudents();
  const classes = readClasses();
  const attendance = readAttendance();
  const payments = readPayments();
  const grades = readGrades();

  if (reportType === "attendance") {
    const rows = [];
    Object.keys(attendance).sort().forEach((date) => {
      Object.entries(attendance[date] || {}).forEach(([studentId, status]) => {
        const student = students.find((item) => item.id === studentId);
        if (student) rows.push([date, student.name, `${student.grade || "-"} - ${student.section || "-"}`, status]);
      });
    });
    printSchoolReport("تقرير الحضور الشهري", "جميع سجلات الحضور المسجلة", ["التاريخ", "اسم الطالب", "الصف والشعبة", "الحالة"], rows);
    return;
  }

  if (reportType === "fees") {
    const rows = students.map((student) => {
      const studentPayments = payments[student.id] || [];
      const due = studentPayments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
      const paid = studentPayments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
      return [student.name, `${student.grade || "-"} - ${student.section || "-"}`, `${due} ₪`, `${paid} ₪`, `${Math.max(0, due - paid)} ₪`];
    });
    printSchoolReport("تقرير الرسوم", "المحصّل والمتبقي حسب بيانات الطلاب", ["اسم الطالب", "الصف والشعبة", "المستحق", "المدفوع", "المتبقي"], rows);
    return;
  }

  if (reportType === "grades") {
    const rows = [];
    students.forEach((student) => {
      const studentGrades = grades[student.id] || [];
      if (!studentGrades.length) {
        rows.push([student.name, `${student.grade || "-"} - ${student.section || "-"}`, "-", "-", "-"]);
      } else {
        studentGrades.forEach((item) => {
          rows.push([student.name, `${student.grade || "-"} - ${student.section || "-"}`, item.subject, item.grade, item.maximum]);
        });
      }
    });
    printSchoolReport("كشف الدرجات", "درجات الطلاب المسجلة", ["اسم الطالب", "الصف والشعبة", "المادة", "الدرجة", "من"], rows);
    return;
  }

  if (reportType === "absences") {
    const rows = [];
    Object.keys(attendance).sort().forEach((date) => {
      Object.entries(attendance[date] || {}).forEach(([studentId, status]) => {
        if (status !== "غائب" && status !== "متأخر") return;
        const student = students.find((item) => item.id === studentId);
        if (student) rows.push([date, student.name, `${student.grade || "-"} - ${student.section || "-"}`, status]);
      });
    });
    printSchoolReport("قائمة الغياب والتأخر", "جميع الغيابات والتأخرات المسجلة", ["التاريخ", "اسم الطالب", "الصف والشعبة", "الحالة"], rows);
    return;
  }

  if (reportType === "debtors") {
    const rows = students.map((student) => {
      const studentPayments = payments[student.id] || [];
      const due = studentPayments.reduce((sum, item) => sum + (Number(item.due) || 0), 0);
      const paid = studentPayments.reduce((sum, item) => sum + (Number(item.paid) || 0), 0);
      return { student, remaining: Math.max(0, due - paid) };
    }).filter((item) => item.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining)
      .map((item) => [item.student.name, `${item.student.grade || "-"} - ${item.student.section || "-"}`, `${item.remaining} ₪`]);
    printSchoolReport("قائمة المتأخرين بالرسوم", "الطلاب الذين لديهم رصيد متبقي", ["اسم الطالب", "الصف والشعبة", "المتبقي"], rows);
    return;
  }

  if (reportType === "summary") {
    const rows = [
      ["إجمالي الطلاب", students.length],
      ["إجمالي الشعب", classes.length],
      ["أيام الحضور المسجلة", Object.keys(attendance).length],
      ["سجلات الغياب", Object.values(attendance).reduce((count, records) => count + Object.values(records).filter((status) => status === "غائب").length, 0)],
      ["سجلات التأخر", Object.values(attendance).reduce((count, records) => count + Object.values(records).filter((status) => status === "متأخر").length, 0)]
    ];
    printSchoolReport("ملخص المدير", "إحصاءات عامة للمدرسة", ["البيان", "القيمة"], rows);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  ensureGradeOptions();
  ensureTeacherSelect();
  const teachersNavLink = document.querySelector("a.n-staff");
  if (teachersNavLink) {
    teachersNavLink.innerHTML = "<i>⚙</i>المعلمين";
    document.querySelector("a.n-fees")?.insertAdjacentElement("afterend", teachersNavLink);
  }

  const form = document.querySelector("#addStudentForm");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    addStudent(form);
  });

  const classForm = document.querySelector("#addClassForm");
  classForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    addClass(classForm);
  });

  document.querySelector("#studentSearch")?.addEventListener("input", renderStudents);
  document.querySelector("#studentGradeFilter")?.addEventListener("change", renderStudents);
  document.querySelector("#studentClassFilter")?.addEventListener("change", renderStudents);
  document.querySelector("#dashboardStudentSearch")?.addEventListener("input", renderDashboard);
  document.querySelector("#dashboardGradeFilter")?.addEventListener("change", renderDashboard);
  document.querySelector("#dashboardClassFilter")?.addEventListener("change", renderDashboard);
  document.querySelector("#feesSearch")?.addEventListener("input", renderFees);
  document.querySelector("#importStudents")?.addEventListener("change", (event) => {
    if (event.target.files[0]) importStudents(event.target.files[0]);
  });
  document.querySelector("#exportStudents")?.addEventListener("click", exportStudents);
  document.querySelector("#attendanceClassFilter")?.addEventListener("change", renderAttendance);
  document.querySelector("#timetableClassFilter")?.addEventListener("change", renderTimetable);
  document.querySelector("#saveTimetable")?.addEventListener("click", saveCurrentTimetable);
  document.querySelector("#addTimetablePeriod")?.addEventListener("click", addTimetablePeriod);
  document.querySelector("#whatsappStudent")?.addEventListener("change", (event) => {
    const student = readStudents().find((item) => item.id === event.target.value);
    const number = document.querySelector("#whatsappNumber");
    if (number && student) number.value = student.phone || "";
    const templateId = document.querySelector("#whatsappTemplate")?.value;
    const template = readWhatsappTemplates().find((item) => item.id === templateId);
    if (template) fillWhatsappTemplate(template);
  });
  document.querySelector("#whatsappTemplate")?.addEventListener("change", (event) => {
    if (!event.target.value) {
      const message = document.querySelector("#whatsappMessage");
      if (message) message.value = "";
      return;
    }
    const template = readWhatsappTemplates().find((item) => item.id === event.target.value);
    fillWhatsappTemplate(template);
  });
  document.querySelector("#openWhatsappSend")?.addEventListener("click", () => {
    const numberInput = document.querySelector("#whatsappNumber");
    const messageInput = document.querySelector("#whatsappMessage");
    const number = String(numberInput?.value || "").replace(/[^\d]/g, "");
    const message = String(messageInput?.value || "").trim();
    if (!number) {
      alert("اختر طالبًا لديه رقم أو أدخل رقم واتساب يدويًا.");
      return;
    }
    if (!message) {
      alert("اكتب نص الرسالة أولًا.");
      return;
    }
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  });
  document.querySelector("#clearWhatsappMessage")?.addEventListener("click", () => {
    const message = document.querySelector("#whatsappMessage");
    if (message) message.value = "";
  });
  document.querySelector("#addWhatsappTemplate")?.addEventListener("click", () => {
    const nameInput = document.querySelector("#whatsappTemplateName");
    const name = nameInput?.value.trim();
    const message = document.querySelector("#whatsappMessage")?.value.trim();
    if (!name) {
      alert("أدخل اسم القالب.");
      return;
    }
    if (!message) {
      alert("اكتب نص الرسالة في خانة نص الرسالة أولًا.");
      return;
    }
    const templates = readWhatsappTemplates();
    templates.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name,
      text: message
    });
    saveWhatsappTemplates(templates);
    if (nameInput) nameInput.value = "";
    renderWhatsapp();
  });
  [
    ["#reportAttendance", "attendance"],
    ["#reportFees", "fees"],
    ["#reportGrades", "grades"],
    ["#reportAbsences", "absences"],
    ["#reportDebtors", "debtors"],
    ["#reportSummary", "summary"]
  ].forEach(([selector, reportType]) => {
    document.querySelector(selector)?.addEventListener("click", () => generateSchoolReports(reportType));
  });
  document.querySelector("#timetableContainer")?.addEventListener("change", (event) => {
    if (!event.target.classList.contains("timetableHoliday")) return;
    const day = event.target.dataset.day;
    document.querySelectorAll(".timetableSubject").forEach((input) => {
      if (input.dataset.day !== day) return;
      input.disabled = event.target.checked;
      if (event.target.checked) {
        input.value = "إجازة";
      } else if (input.value === "إجازة") {
        input.value = "";
      }
    });
  });
  document.querySelector("#saveAttendance")?.addEventListener("click", () => {
    const date = document.querySelector("#attendanceDate")?.value;
    if (!date) {
      alert("اختر تاريخ الحضور أولاً.");
      return;
    }

    const records = {};
    document.querySelectorAll("#attendanceTable tbody tr").forEach((row) => {
      const selected = row.querySelector('input[type="radio"]:checked');
      if (row.dataset.studentId && selected) records[row.dataset.studentId] = selected.value;
    });

    const attendance = readAttendance();
    attendance[date] = records;
    saveAttendance(attendance);
    printDailyAbsenceReport(date, records);
  });

  window.addEventListener("hashchange", () => {
    if (location.hash === "#student") {
      renderStudentProfile(sessionStorage.getItem("selectedStudentId"));
    }
  });

  refreshClassOptions();
  refreshTimetableOptions();
  refreshTeacherOptions();
  renderClasses();
  renderTeachers();
  renderAttendance();
  renderDashboard();
  renderStudents();
  renderFees();
  renderWhatsapp();
  if (location.hash === "#student") {
    renderStudentProfile(sessionStorage.getItem("selectedStudentId"));
  }
});
