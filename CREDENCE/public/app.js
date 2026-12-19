const eventsSection = document.querySelector("#events");
const eventForm = document.querySelector("#event-form");
const eventMessage = document.querySelector("#event-message");
const selectedEvent = document.querySelector("#selected-event");
const registrationForm = document.querySelector("#registration-form");
const registrationMessage = document.querySelector("#registration-message");
const participantType = document.querySelector("#participant-type");
const studentFields = document.querySelector("#student-fields");
const externalFields = document.querySelector("#external-fields");
const rollNumber = document.querySelector("#roll-number");
const department = document.querySelector("#department");
const organization = document.querySelector("#organization");
const contactDetails = document.querySelector("#contact-details");

let selectedEventId = null;

function escapeHtml(value) {
  const replacements = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  };

  return String(value).replace(/[&<>"']/g, (character) => {
    return replacements[character];
  });
}

function formatDate(dateText) {
  const date = new Date(`${dateText}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateText;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "long"
  }).format(date);
}

function showEvents(events) {
  if (events.length === 0) {
    eventsSection.innerHTML = "<p>No events have been added yet.</p>";
    return;
  }

  eventsSection.innerHTML = events.map((event) => `
    <article class="event-card">
      <h3>${escapeHtml(event.name)}</h3>
      <p>${escapeHtml(formatDate(event.date))}</p>
      <p>${escapeHtml(event.description)}</p>
      <button type="button" data-event-id="${escapeHtml(event.id)}">
        Register
      </button>
    </article>
  `).join("");
}

async function loadEvents() {
  eventsSection.setAttribute("aria-busy", "true");

  try {
    const response = await fetch("/api/events");
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not load the events.");
    }

    showEvents(result.events);
  } catch (error) {
    eventsSection.textContent = error.message;
  } finally {
    eventsSection.removeAttribute("aria-busy");
  }
}

eventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  eventMessage.textContent = "Saving event...";

  const formData = new FormData(eventForm);
  const newEvent = Object.fromEntries(formData.entries());

  try {
    const response = await fetch("/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(newEvent)
    });
    const result = await response.json();

    if (!response.ok) {
      eventMessage.textContent = result.error || "The event could not be saved.";
      return;
    }

    eventForm.reset();
    eventMessage.textContent = `${result.event.name} was saved and added to the list.`;
    await loadEvents();
  } catch {
    eventMessage.textContent = "Could not contact the server. Check that it is running.";
  }
});

eventsSection.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-event-id]");

  if (!button) {
    return;
  }

  const eventCard = button.closest(".event-card");
  const eventName = eventCard.querySelector("h3").textContent;
  selectedEventId = button.dataset.eventId;
  selectedEvent.textContent = `You are registering for: ${eventName}`;
  registrationForm.hidden = false;
  registrationMessage.textContent = "";
  registrationForm.scrollIntoView({ behavior: "smooth", block: "start" });
});

participantType.addEventListener("change", () => {
  const isStudent = participantType.value === "student";
  const isExternal = participantType.value === "external";

  studentFields.hidden = !isStudent;
  externalFields.hidden = !isExternal;

  rollNumber.disabled = !isStudent;
  department.disabled = !isStudent;
  organization.disabled = !isExternal;
  contactDetails.disabled = !isExternal;

  rollNumber.required = isStudent;
  department.required = isStudent;
  organization.required = isExternal;
  contactDetails.required = isExternal;
});

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!selectedEventId) {
    registrationMessage.textContent = "Choose an event before registering.";
    return;
  }

  const formData = new FormData(registrationForm);
  const registration = Object.fromEntries(formData.entries());
  const registrationUrl = `/api/events/${encodeURIComponent(selectedEventId)}/registrations`;

  try {
    const response = await fetch(registrationUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(registration)
    });
    const result = await response.json();

    if (!response.ok) {
      registrationMessage.textContent = result.error || "Registration could not be saved.";
      return;
    }

    registrationMessage.textContent =
      `${result.message} Your registration number is ${result.registrationId}.`;
    registrationForm.reset();
    registrationForm.hidden = true;
    selectedEventId = null;
    selectedEvent.textContent = "Choose an event above to register.";
    participantType.dispatchEvent(new Event("change"));
  } catch {
    registrationMessage.textContent = "Could not contact the server. Check that it is running.";
  }
});

loadEvents();
