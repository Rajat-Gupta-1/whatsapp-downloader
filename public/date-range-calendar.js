// A local date-only picker: timezone conversion belongs to the server.
class InvoiceDateRangeCalendar {
  constructor() {
    this.today = new Date().toISOString().slice(0, 10);
    this.maximumDays = 91;
    this.start = "";
    this.end = "";
    this.dialog = document.getElementById("date-range-dialog");
    this.button = document.getElementById("date-range-button");
    this.grid = document.getElementById("calendar-months");
    this.month = document.getElementById("calendar-month");
    this.year = document.getElementById("calendar-year");
    this.button.addEventListener("click", () => this.open());
    document.getElementById("range-cancel").addEventListener("click", () => this.dialog.close());
    document.getElementById("range-apply").addEventListener("click", () => this.apply());
    document.getElementById("range-reset").addEventListener("click", () => { this.start = ""; this.end = ""; this.render(); });
    document.getElementById("calendar-previous").addEventListener("click", () => this.navigate(-1));
    document.getElementById("calendar-next").addEventListener("click", () => this.navigate(1));
    for (const select of [this.month, this.year]) select.addEventListener("change", () => {
      this.anchor = new Date(Date.UTC(Number(this.year.value), Number(this.month.value), 1)); this.render();
    });
    for (const preset of this.dialog.querySelectorAll("[data-range-days]")) preset.addEventListener("click", () => {
      this.end = this.today; this.start = this.shift(this.today, 1 - Number(preset.dataset.rangeDays));
      this.anchor = this.monthOf(this.start); this.render();
    });
    this.grid.addEventListener("keydown", event => {
      const amount = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
      if (!amount || !event.target.dataset.date) return;
      event.preventDefault();
      const target = this.shift(event.target.dataset.date, amount);
      if (target < "1970-01-01" || target > this.today) return;
      const existing = this.grid.querySelector(`[data-date="${target}"]`);
      if (!existing || !existing.getClientRects().length) { this.anchor = this.monthOf(target); this.render(); }
      this.grid.querySelector(`[data-date="${target}"]:not(:disabled)`)?.focus();
    });
  }

  parse(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= "1970-01-01" ? date : null;
  }
  shift(value, days) { return new Date(this.parse(value).getTime() + days * 86400000).toISOString().slice(0, 10); }
  monthOf(value) { const date = this.parse(value); date.setUTCDate(1); return date; }
  count() { return this.parse(this.start) && this.parse(this.end) ? Math.round((this.parse(this.end) - this.parse(this.start)) / 86400000) + 1 : 0; }
  format(value) { return this.parse(value)?.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) || "Choose dates"; }

  update(today, maximumDays = 91) {
    if (this.parse(today)) this.today = today;
    this.maximumDays = maximumDays;
  }

  open() {
    this.start = document.getElementById("history-start").value;
    this.end = document.getElementById("history-end").value;
    this.anchor = this.monthOf(this.start || this.today);
    this.month.replaceChildren(...Array.from({ length: 12 }, (_, index) => new Option(
      new Date(Date.UTC(2020, index, 1)).toLocaleString("en-GB", { month: "long", timeZone: "UTC" }), String(index))));
    this.year.replaceChildren(...Array.from({ length: Number(this.today.slice(0, 4)) - 1969 }, (_, index) => {
      const year = Number(this.today.slice(0, 4)) - index; return new Option(String(year), String(year));
    }));
    this.render(); this.dialog.showModal();
  }

  navigate(amount) {
    this.anchor.setUTCMonth(this.anchor.getUTCMonth() + amount);
    this.render();
  }

  render() {
    this.month.value = String(this.anchor.getUTCMonth());
    this.year.value = String(this.anchor.getUTCFullYear());
    document.getElementById("calendar-previous").disabled = this.anchor <= new Date("1970-01-01T00:00:00Z");
    document.getElementById("calendar-next").disabled = this.anchor >= this.monthOf(this.today);
    const days = this.count();
    const valid = days >= 1 && days <= this.maximumDays && this.end <= this.today;
    document.getElementById("range-apply").disabled = !valid;
    document.getElementById("range-summary").textContent = !this.start ? "Choose a start day, then an end day."
      : !this.end ? `Start: ${this.format(this.start)}. Choose an end day within ${this.maximumDays} days.`
      : valid ? `${this.format(this.start)} → ${this.format(this.end)} · ${days} ${days === 1 ? "day" : "days"}, both dates included`
      : `Choose valid past dates in order, at most ${this.maximumDays} days including both dates.`;
    this.grid.replaceChildren();
    for (let index = 0; index < 2; index++) {
      const month = new Date(Date.UTC(this.anchor.getUTCFullYear(), this.anchor.getUTCMonth() + index, 1));
      const section = document.createElement("section"); section.className = "calendar-month-panel";
      const heading = document.createElement("h3"); heading.textContent = month.toLocaleDateString("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
      section.append(heading);
      const weekdays = document.createElement("div"); weekdays.className = "calendar-grid calendar-weekdays"; weekdays.setAttribute("aria-hidden", "true");
      for (const name of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]) { const label = document.createElement("span"); label.textContent = name; weekdays.append(label); }
      section.append(weekdays);
      const grid = document.createElement("div"); grid.className = "calendar-grid";
      for (let blank = 0; blank < (month.getUTCDay() + 6) % 7; blank++) grid.append(document.createElement("span"));
      const total = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
      for (let day = 1; day <= total; day++) {
        const value = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day)).toISOString().slice(0, 10);
        const button = document.createElement("button"); button.type = "button"; button.textContent = String(day); button.dataset.date = value;
        button.setAttribute("aria-label", this.format(value));
        const chosen = Boolean(this.parse(this.start) && this.parse(this.end) && value >= this.start && value <= this.end);
        button.setAttribute("aria-pressed", String(chosen || value === this.start));
        if (chosen) button.classList.add("in-range");
        if (value === this.start || value === this.end) button.classList.add("range-edge");
        if (value === this.today) button.classList.add("calendar-today");
        const distance = this.parse(this.start) ? Math.abs((this.parse(value) - this.parse(this.start)) / 86400000) + 1 : 0;
        button.disabled = value > this.today || value < "1970-01-01" || Boolean(this.start && !this.end && distance > this.maximumDays);
        button.addEventListener("click", () => {
          if (!this.parse(this.start) || this.end) { this.start = value; this.end = ""; }
          else { this.end = value; if (this.end < this.start) [this.start, this.end] = [this.end, this.start]; }
          this.render();
          this.grid.querySelector(`[data-date="${value}"]`)?.focus();
        });
        grid.append(button);
      }
      section.append(grid); this.grid.append(section);
    }
  }

  apply() {
    if (document.getElementById("range-apply").disabled) return;
    document.getElementById("history-start").value = this.start;
    document.getElementById("history-end").value = this.end;
    this.button.textContent = `${this.format(this.start)} → ${this.format(this.end)} · ${this.count()} days`;
    this.dialog.close(); this.button.focus();
  }
}
window.InvoiceDateRangeCalendar = InvoiceDateRangeCalendar;
