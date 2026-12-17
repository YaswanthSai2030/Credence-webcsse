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
    alert(`You clicked Register for ${eventName}`);
  }
});
eventsSection.addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    const eventCard = event.target.closest(".event-card");
    const eventName = eventCard.querySelector("h3").textContent;
   const registrationForm = document.querySelector("#registration-form");
const registrationMessage = document.querySelector("#registration-message");

eventsSection.addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    registrationForm.hidden = false;
    registrationMessage.textContent = "";
  }
});   
});