const events = [
  {
    name: "TechFest",
    date: "March 15, 2027",
    description: "A day of technology talks and competitions."
  },
  {
    name: "Design Workshop",
    date: "March 22, 2027",
    description: "A hands-on workshop for creative ideas."
  }
];

const eventsSection = document.querySelector("#events");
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

eventsSection.innerHTML = events.map((event) => {
  return `
    <article class="event-card">
      <h3>${event.name}</h3>
      <p>${event.date}</p>
      <p>${event.description}</p>
      <button type="button">Register</button>
    </article>
  `;
}).join("");


eventsSection.addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    const eventCard = event.target.closest(".event-card");
    const eventName = eventCard.querySelector("h3").textContent;

    selectedEvent.textContent = `You are registering for: ${eventName}`;
    registrationForm.hidden = false;
    registrationMessage.textContent = "";
  }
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
//explain the below syntax


registrationForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(registrationForm);
  const registration = Object.fromEntries(formData.entries());

  registration.eventName = selectedEvent.textContent;//explain what is this line doing .this 

  registrationMessage.textContent =
    `Thanks, ${registration.name}. Your registration form is complete for ${registration.eventName}.`;

  registrationForm.reset();
  registrationForm.hidden = true;
  selectedEvent.textContent = "Choose an event above to register.";
});

