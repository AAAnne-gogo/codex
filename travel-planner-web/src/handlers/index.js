export function formToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

export function fillForm(form, values) {
  Object.entries(values).forEach(([key, value]) => {
    const field = form.elements[key];
    if (!field) {
      return;
    }
    field.value = value ?? "";
  });
}

export function clearEditField(form, hiddenFieldName) {
  if (form.elements[hiddenFieldName]) {
    form.elements[hiddenFieldName].value = "";
  }
}

export function resetForm(form, hiddenFieldName) {
  form.reset();
  clearEditField(form, hiddenFieldName);
}
