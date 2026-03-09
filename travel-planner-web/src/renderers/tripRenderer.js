export function syncTripForm(form, trip) {
  form.elements.title.value = trip.title;
  form.elements.startDate.value = trip.startDate;
  form.elements.endDate.value = trip.endDate;
  form.elements.totalBudget.value = trip.totalBudget;
  form.elements.pace.value = trip.pace;
  form.elements.notes.value = trip.notes;
}
