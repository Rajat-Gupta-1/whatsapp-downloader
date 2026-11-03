class SearchableGroupPicker {
  constructor(ids, placeholder) {
    for (const [name, id] of Object.entries(ids)) this[name] = document.getElementById(id);
    this.placeholder = placeholder;
    this.items = [];
    this.signature = "";
    this.button.addEventListener("click", () => this.popup.hidden ? this.open() : this.close());
    this.search.addEventListener("input", () => this.render());
    this.select.addEventListener("change", () => this.render());
    this.root.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.preventDefault(); this.close(); return; }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      if (this.popup.hidden) { event.preventDefault(); this.open(); return; }
      if (["Home", "End"].includes(event.key) && event.target === this.search) return;
      const options = [...this.options.querySelectorAll("button:not(:disabled)")];
      if (!options.length) return;
      event.preventDefault();
      const index = options.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
        : event.key === "ArrowDown" ? Math.min(index + 1, options.length - 1) : Math.max(index - 1, 0);
      options[next].focus();
    });
    document.addEventListener("click", event => { if (!this.root.contains(event.target)) this.close(false); });
    this.root.addEventListener("focusout", () => setTimeout(() => {
      if (!this.root.contains(document.activeElement)) this.close(false);
    }, 0));
  }
  update(items) {
    this.items = items;
    const signature = JSON.stringify(items);
    if (signature !== this.signature) {
      this.signature = signature;
      const selected = this.select.value;
      this.select.replaceChildren(new Option(this.placeholder, ""), ...items.map(item => {
        const option = new Option(item.label, item.value); option.disabled = Boolean(item.disabled); return option;
      }));
      this.select.value = items.some(item => item.value === selected && !item.disabled) ? selected : "";
    }
    this.render();
  }
  render() {
    this.text.textContent = this.select.selectedOptions[0]?.textContent || this.placeholder;
    if (this.options.contains(document.activeElement)) return;
    const query = this.search.value.trim().toLocaleLowerCase();
    const visible = this.items.filter(item => (item.searchText || item.label).toLocaleLowerCase().includes(query));
    this.options.replaceChildren(...visible.map(item => {
      const button = document.createElement("button"); button.type = "button";
      button.setAttribute("role", "option"); button.setAttribute("aria-selected", String(item.value === this.select.value));
      button.textContent = item.label; button.disabled = Boolean(item.disabled);
      button.addEventListener("click", () => {
        this.select.value = item.value; this.select.dispatchEvent(new Event("change")); this.close();
      });
      return button;
    }));
    this.empty.hidden = visible.length > 0;
  }
  open() { this.popup.hidden = false; this.button.setAttribute("aria-expanded", "true"); this.search.value = ""; this.render(); this.search.focus(); }
  close(returnFocus = true) { this.popup.hidden = true; this.button.setAttribute("aria-expanded", "false"); if (returnFocus) this.button.focus(); }
}
window.SearchableGroupPicker = SearchableGroupPicker;
