document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function renderParticipants(activityCard, activityName, participants) {
    const participantsSection = activityCard.querySelector(".participants-section");
    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = "Participants";

    if (participants.length > 0) {
      const participantsList = document.createElement("ul");
      participantsList.className = "participants-list";

      participants.forEach((email) => {
        const participant = document.createElement("li");
        participant.className = "participant-row";

        const participantEmail = document.createElement("span");
        participantEmail.className = "participant-email";
        participantEmail.textContent = email;
        participant.appendChild(participantEmail);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-participant-button";
        removeButton.dataset.activityName = activityName;
        removeButton.dataset.email = email;
        removeButton.setAttribute("aria-label", `Unregister ${email} from ${activityName}`);
        removeButton.title = "Unregister participant";

        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        icon.setAttribute("focusable", "false");
        icon.innerHTML =
          '<path d="M3 6h18m-2 0-.9 14.4a2 2 0 0 1-2 1.6H7.9a2 2 0 0 1-2-1.6L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-7 4v7m6-7v7" />';
        removeButton.appendChild(icon);
        participant.appendChild(removeButton);
        participantsList.appendChild(participant);
      });

      participantsSection.replaceChildren(participantsHeading, participantsList);
    } else {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "participants-empty";
      emptyMessage.textContent = "No participants yet.";
      participantsSection.replaceChildren(participantsHeading, emptyMessage);
    }

    const availability = activityCard.querySelector(".activity-availability");
    const spotsLeft = Number(activityCard.dataset.maxParticipants) - participants.length;
    availability.innerHTML = `<strong>Availability:</strong> ${spotsLeft} spots left`;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.activityName = name;
        activityCard.dataset.maxParticipants = details.max_participants;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability"></p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        activityCard.appendChild(participantsSection);
        renderParticipants(activityCard, name, details.participants);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        const activityCard = Array.from(activitiesList.children).find(
          (card) => card.dataset.activityName === activity
        );
        if (activityCard) {
          const participants = Array.from(
            activityCard.querySelectorAll(".participant-email"),
            (participant) => participant.textContent
          );
          renderParticipants(activityCard, activity, [...participants, email]);
        }
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".remove-participant-button");
    if (!removeButton) {
      return;
    }

    const { activityName, email } = removeButton.dataset;
    removeButton.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to unregister participant");
      }

      const activityCard = removeButton.closest(".activity-card");
      const participants = Array.from(
        activityCard.querySelectorAll(".participant-email"),
        (participant) => participant.textContent
      ).filter((participant) => participant !== email);
      renderParticipants(activityCard, activityName, participants);

      messageDiv.textContent = result.message;
      messageDiv.className = "success";
    } catch (error) {
      messageDiv.textContent = error.message || "Failed to unregister participant.";
      messageDiv.className = "error";
      console.error("Error unregistering participant:", error);
    } finally {
      removeButton.disabled = false;
    }

    messageDiv.classList.remove("hidden");
    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  });

  // Initialize app
  fetchActivities();
});
