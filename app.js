
// -- Mock Data & Helper Functions --

/**
 * Helper to calculate transplant days based on plant name.
 */
function calculateTransplantDays(plantName) {
    const name = plantName.toLowerCase();
    if (name.includes('tomato')) return 42; // 6 weeks
    if (name.includes('basil')) return 28; // 4 weeks
    if (name.includes('pepper')) return 56; // 8 weeks
    if (name.includes('lettuce') || name.includes('greens')) return 21; // 3 weeks
    if (name.includes('cucumber') || name.includes('squash')) return 21; // 3 weeks
    return null;
}

/**
 * Calculates a specific date string for transplanting.
 */
function calculateTransplantDate(plantName, plantingDateStr) {
    const days = calculateTransplantDays(plantName);
    if (!days) return null;

    const date = new Date(plantingDateStr);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0]; // Store as YYYY-MM-DD
}

/**
 * Mocks the Gemini AI response.
 * Generates a schedule based on plant type, planting date, and sowing method.
 */
function generateSchedule(plantId, plantName, plantingDateStr, sowingMethod = 'outdoor', plotName = '') {
    const plantingDate = new Date(plantingDateStr);
    const schedule = [];
    const idBase = Date.now();
    const name = plantName.toLowerCase();

    // Helper to create event with plantId
    const createEvent = (idSuffix, title, start, type, description) => ({
        id: `${idBase}-${idSuffix}`,
        title,
        start,
        type,
        extendedProps: {
            plantId: plantId,
            description,
            type,
            plot: plotName
        }
    });

    // 1. Add Planting Event
    const action = sowingMethod === 'indoor' ? 'Started Seeds for' : 'Planted';
    schedule.push(createEvent('plant', `${action} ${plantName}`, plantingDateStr, 'plant',
        sowingMethod === 'indoor'
            ? `You started ${plantName} seeds indoors! Keep them warm and moist under grow lights or a sunny window.`
            : `You planted ${plantName} outdoors! Make sure the soil is moist and they are in a sunny spot.`
    ));

    // Generic logic for demonstration
    // In a real app, this would come from the AI
    let waterFreq = 3; // days
    let harvestDays = 60; // days
    let trimDays = [30, 45]; // days after planting
    let transplantDay = null; // days after planting

    if (name.includes('tomato')) {
        waterFreq = 2;
        harvestDays = 85;
        trimDays = [20, 40, 60];
    } else if (name.includes('basil')) {
        waterFreq = 1; // thirsty
        harvestDays = 45;
        trimDays = [20, 35];
    } else if (name.includes('pepper')) {
        waterFreq = 3;
        harvestDays = 90;
        trimDays = [30, 60];
    } else if (name.includes('succulent')) {
        waterFreq = 14;
        harvestDays = 365;
        trimDays = [];
    }

    // Generate Transplant Event (if indoor)
    // Use the helper logic to ensure consistency
    const daysToTransplant = calculateTransplantDays(plantName);
    if (sowingMethod === 'indoor' && daysToTransplant) {
        const tDate = new Date(plantingDate);
        tDate.setDate(plantingDate.getDate() + daysToTransplant);
        schedule.push(createEvent('transplant', `Transplant ${plantName}`, tDate.toISOString().split('T')[0], 'plant',
            `It's time to move your ${plantName} outdoors! Harden them off for a few days first.`
        ));
    }

    // Generate Watering Events (for next 60 days)
    for (let i = 1; i <= 60; i += waterFreq) {
        const date = new Date(plantingDate);
        date.setDate(plantingDate.getDate() + i);
        schedule.push(createEvent(`water-${i}`, `Water ${plantName}`, date.toISOString().split('T')[0], 'water',
            `Check soil moisture for ${plantName}. If dry, water thoroughly at the base.`
        ));
    }

    // Generate Trim Events
    trimDays.forEach((days, idx) => {
        const date = new Date(plantingDate);
        date.setDate(plantingDate.getDate() + days);
        schedule.push(createEvent(`trim-${idx}`, `Trim ${plantName}`, date.toISOString().split('T')[0], 'trim',
            `Time to prune ${plantName} to encourage growth and remove dead leaves.`
        ));
    });

    // Generate Harvest Event
    const harvestDate = new Date(plantingDate);
    harvestDate.setDate(plantingDate.getDate() + harvestDays);
    schedule.push(createEvent('harvest', `Harvest ${plantName}`, harvestDate.toISOString().split('T')[0], 'harvest',
        `Your ${plantName} should be ready! Look for ripe colors and firm texture.`
    ));

    return schedule;
}

/**
 * Mock Weather Data
 */
function getMockWeather() {
    return {
        temp: 72,
        condition: 'Sunny',
        icon: 'fa-sun',
        forecast: 'Clear skies expected all week.'
    };
}

/**
 * Gets consistent mock weather for a specific date
 */
// North Plains, OR adjustments
function getWeatherForDate(dateStr) {
    // specific date string "YYYY-MM-DD"
    if (!dateStr) return null;

    // Simple hash of date string to get consistent result
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
        hash = (hash << 5) - hash + dateStr.charCodeAt(i);
        hash |= 0;
    }
    const absHash = Math.abs(hash);

    // Weighted distribution for Oregon (Rainier/Cloudier)
    // 0-40: Rain/Cloudy (40%)
    // 40-70: Clouds/Sun (30%)
    // 70-100: Sun (30%)

    const types = [
        { icon: 'fa-sun', tempBase: 65, color: 'text-yellow-400' }, // Sunny
        { icon: 'fa-cloud-sun', tempBase: 60, color: 'text-orange-300' }, // Partly Cloudy
        { icon: 'fa-cloud', tempBase: 55, color: 'text-gray-400' }, // Cloudy
        { icon: 'fa-cloud-rain', tempBase: 52, color: 'text-blue-400' }, // Rain
        { icon: 'fa-bolt', tempBase: 55, color: 'text-yellow-500' }  // Storm
    ];

    // Custom Weighted Pick using hash
    const val = absHash % 100;
    let typeIndex = 0;

    if (val < 15) typeIndex = 3; // Rain (15%)
    else if (val < 30) typeIndex = 2; // Cloudy (15%)
    else if (val < 40) typeIndex = 4; // Storm (5%) (Winter storms)
    else if (val < 70) typeIndex = 1; // Partly Cloudy (30%)
    else typeIndex = 0; // Sunny (30%)

    const weather = types[typeIndex];

    // Add some random variation to temp based on another part of hash
    const tempVariation = (absHash % 12) - 6; // -6 to +6
    const temp = weather.tempBase + tempVariation;

    const wind = (absHash % 12) + 5; // 5-17 mph (Common breeze)
    const humidity = (absHash % 40) + 45; // 45-85% (More humid)

    // Deterministic description
    const descs = [
        "Perfect day for gardening! Enjoy the sunshine.",
        "A bit breezy but great for outdoor tasks.",
        "Consider watering early, it's going to be warm.",
        "Good day for indoor plant care or planning.",
        "Make sure delicate plants are protected from wind.",
        "High humidity today, watch out for fungal issues."
    ];
    const desc = descs[absHash % descs.length];

    return {
        ...weather,
        temp,
        wind: `${wind} mph`,
        humidity: `${humidity}%`,
        desc
    };
}

/**
 * Mock AI Chat Response
 */
async function getMockChatResponse(query) {
    // Simulate network delay
    await new Promise(r => setTimeout(r, 800));

    const q = query.toLowerCase();
    if (q.includes('tomato')) return "Tomatoes love sun! Make sure they get at least 6-8 hours of direct sunlight per day.";
    if (q.includes('water')) return "It's best to water in the early morning to minimize evaporation and fungal growth.";
    if (q.includes('indoor') || q.includes('transplant')) return "When starting seeds indoors, wait until they have at least 2 sets of true leaves before transplanting.";
    if (q.includes('fertiliz')) return "A balanced 10-10-10 fertilizer is good for most vegetables, but switch to low-nitrogen once they start flowering.";

    return "That's a great gardening question! Based on general advice, ensure your soil is well-draining and nutrient-rich.";
}


// -- App Logic --

document.addEventListener('DOMContentLoaded', () => {

    // State
    const state = {
        plants: JSON.parse(localStorage.getItem('garden_plants')) || [],
        events: JSON.parse(localStorage.getItem('garden_events')) || [],
        plots: JSON.parse(localStorage.getItem('garden_plots')) || ['Main Garden', 'Raised Bed', 'Containers'],
        location: {
            zipcode: '97136',
            city: 'North Plains, OR'
        }
    };

    // Data Migration: Convert legacy string plots to objects
    if (state.plots.length > 0 && typeof state.plots[0] === 'string') {
        state.plots = state.plots.map(name => ({
            name: name,
            length: 0,
            width: 0
        }));
        localStorage.setItem('garden_plots', JSON.stringify(state.plots));
    }

    // Event Migration: Ensure all events have plot data
    // We rebuild events from plants on load (lazy migration)
    state.events = [];
    state.plants.forEach(p => {
        // Migration: Backfill transplant date for indoor plants
        if (p.sowingMethod === 'indoor' && !p.transplantDate) {
            p.transplantDate = calculateTransplantDate(p.name, p.date);
        }
        state.events.push(...generateSchedule(p.id, p.name, p.date, p.sowingMethod, p.plot));
    });
    // Save potentially updated plants (due to migration)
    localStorage.setItem('garden_plants', JSON.stringify(state.plants));
    localStorage.setItem('garden_events', JSON.stringify(state.events));

    // DOM Elements
    const calendarEl = document.getElementById('calendar');
    const form = document.getElementById('plant-form');
    const plantListEl = document.getElementById('plant-list');
    const weatherWidget = document.getElementById('weather-widget');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatHistory = document.getElementById('chat-history');

    // Plot Elements
    const plotSelect = document.getElementById('plant-plot');
    const editPlotSelect = document.getElementById('edit-plant-plot');
    const addPlotBtn = document.getElementById('add-plot-btn');
    const calendarFilter = document.getElementById('calendar-filter');

    // Modal Elements (Event Details)
    const modal = document.getElementById('event-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalDate = document.getElementById('modal-date');
    const modalBody = document.getElementById('modal-body');
    const closeBtn = document.getElementById('close-modal');
    const closeBtn2 = document.getElementById('close-modal-btn');

    // Modal Elements (Edit Plant)
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const editIdInput = document.getElementById('edit-plant-id');
    const editNameInput = document.getElementById('edit-plant-name');
    const closeEditBtn = document.getElementById('close-edit-btn');

    // Journey Modal Elements
    const journeyModal = document.getElementById('journey-modal');
    const journeyTitle = document.getElementById('journey-title');
    const journeyBody = document.getElementById('journey-body');
    const closeJourneyBtn = document.getElementById('close-journey');

    // Rename Modal Elements
    const renameModal = document.getElementById('rename-modal');
    const renameForm = document.getElementById('rename-form');
    const renameInput = document.getElementById('rename-plant-name');
    const renameIdInput = document.getElementById('rename-plant-id');
    const closeRenameBtn = document.getElementById('close-rename-btn');

    // Delete Modal Elements
    const deleteModal = document.getElementById('delete-modal');
    const deleteIdInput = document.getElementById('delete-plant-id');
    const closeDeleteBtn = document.getElementById('close-delete-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

    // Add Plot Modal Elements
    const addPlotModal = document.getElementById('add-plot-modal');
    const addPlotForm = document.getElementById('add-plot-form');
    const newPlotName = document.getElementById('new-plot-name');
    const newPlotLength = document.getElementById('new-plot-length');
    const newPlotWidth = document.getElementById('new-plot-width');
    const closeAddPlotBtn = document.getElementById('close-add-plot-btn');

    // Weather Modal Elements
    const weatherModal = document.getElementById('weather-modal');
    const weatherModalDate = document.getElementById('weather-modal-date');
    const weatherModalIcon = document.getElementById('weather-modal-icon');
    const weatherModalTemp = document.getElementById('weather-modal-temp');
    const weatherModalCondition = document.getElementById('weather-modal-condition');
    const weatherModalWind = document.getElementById('weather-modal-wind');
    const weatherModalHumidity = document.getElementById('weather-modal-humidity');
    const weatherModalDesc = document.getElementById('weather-modal-desc');
    const closeWeatherBtn = document.getElementById('close-weather-modal');

    // Initialize Calendar
    const calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'dayGridMonth',
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,listWeek'
        },
        height: '100%',
        aspectRatio: 1.5,
        events: state.events,
        dayCellContent: function (arg) {
            // Get date string YYYY-MM-DD
            // arg.date is a Date object. Adjust for timezone offset if needed or use simple strip
            // FullCalendar dates are typically local or UTC depending on config.
            // Using toISOString().split('T')[0] might cause issues with timezones if not careful.
            // Safe bet: use arg.date.getDate() for day number
            const dateStr = arg.date.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

            const weather = getWeatherForDate(dateStr);
            const weatherHtml = weather ? `
                <div class="flex flex-col items-end gap-0.5 mt-1 weather-click-target cursor-pointer hover:scale-110 transition-transform" data-date="${dateStr}">
                     <i class="fa-solid ${weather.icon} ${weather.color} text-[10px] pointer-events-none"></i>
                     <span class="text-[9px] text-gray-500 pointer-events-none">${weather.temp}°</span>
                </div>
            ` : '';

            return {
                html: `
                    <div class="fc-daygrid-day-top-flex flex justify-between w-full px-1">
                        <div class="fc-daygrid-day-number cursor-pointer hover:text-white transition-colors">
                            ${arg.dayNumberText}
                        </div>
                        ${weatherHtml}
                    </div>
                `
            };
        },
        eventClick: function (info) {
            showModal(info.event);
        },
        eventClassNames: function (arg) {
            return [`event-${arg.event.extendedProps.type || 'default'}`];
        }
    });
    calendar.render();

    // Render Initial State
    renderPlantList();
    renderWeather();
    renderPlotOptions();

    // -- Event Listeners --

    // Calendar Filter
    if (calendarFilter) {
        calendarFilter.addEventListener('change', (e) => {
            const filterPlot = e.target.value;
            calendar.removeAllEvents();

            const filteredEvents = filterPlot === 'all'
                ? state.events
                : state.events.filter(evt => evt.extendedProps.plot === filterPlot);

            filteredEvents.forEach(evt => calendar.addEvent(evt));
        });
    }

    // Add Plot Button
    if (addPlotBtn) {
        addPlotBtn.addEventListener('click', openAddPlotModal);
    }

    // Add Plot Modal Listeners
    if (addPlotModal) {
        closeAddPlotBtn.addEventListener('click', hideAddPlotModal);
        addPlotForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveNewPlot();
        });
        addPlotModal.addEventListener('click', (e) => {
            if (e.target === addPlotModal) hideAddPlotModal();
        });
    }

    // Form Submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const nameInput = document.getElementById('plant-name');
        const dateInput = document.getElementById('plant-date');
        const sowingInput = document.querySelector('input[name="sowing-method"]:checked');
        const plotInput = document.getElementById('plant-plot');

        const name = nameInput.value.trim();
        const date = dateInput.value;
        const sowingMethod = sowingInput ? sowingInput.value : 'outdoor';
        const plot = plotInput ? plotInput.value : '';

        if (!name || !date) {
            showToast('Please fill in both fields.', 'error');
            return;
        }

        // 1. Add Plant to State
        const newId = Date.now();

        let transplantDate = null;
        if (sowingMethod === 'indoor') {
            transplantDate = calculateTransplantDate(name, date);
        }

        const newPlant = {
            id: newId,
            name,
            date,
            sowingMethod,
            plot,
            transplantDate
        };
        state.plants.push(newPlant);

        // 2. Generate Schedule
        const newEvents = generateSchedule(newId, name, date, sowingMethod, plot);
        state.events.push(...newEvents);

        // 3. Update DOM & Storage
        localStorage.setItem('garden_plants', JSON.stringify(state.plants));
        localStorage.setItem('garden_events', JSON.stringify(state.events));

        // Add events only if they match current filter
        const currentFilter = calendarFilter ? calendarFilter.value : 'all';
        if (currentFilter === 'all' || currentFilter === plot) {
            newEvents.forEach(evt => calendar.addEvent(evt));
        }
        renderPlantList();

        // Reset Form
        nameInput.value = '';
        dateInput.value = '';

        showToast(`Added ${name} to your garden!`);
    });

    // Chat Submit
    if (chatForm) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const query = chatInput.value.trim();
            if (!query) return;

            // User Message
            addChatMessage(query, 'user');
            chatInput.value = '';

            // AI Typing...
            const loadingId = addChatMessage('Thinking...', 'ai', true);

            // Get Response
            const response = await getMockChatResponse(query);

            // Remove loading and add response
            document.getElementById(loadingId).remove();
            addChatMessage(response, 'ai');
        });
    }

    // Modal Closing
    // Modal Closing
    if (closeBtn) {
        closeBtn.addEventListener('click', hideModal);
    }
    if (closeBtn2) {
        closeBtn2.addEventListener('click', hideModal);
    }

    if (closeJourneyBtn) {
        closeJourneyBtn.addEventListener('click', hideJourneyModal);
    }

    // Close on click outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });

    if (journeyModal) {
        journeyModal.addEventListener('click', (e) => {
            if (e.target === journeyModal) hideJourneyModal();
        });
    }

    // Weather Modal Listeners
    if (weatherModal) {
        closeWeatherBtn.addEventListener('click', hideWeatherModal);
        weatherModal.addEventListener('click', (e) => {
            if (e.target === weatherModal) hideWeatherModal();
        });
    }

    // Global listener for dynamic weather icons
    document.addEventListener('click', (e) => {
        const target = e.target.closest('.weather-click-target');
        if (target) {
            e.preventDefault();
            e.stopPropagation(); // Stop calendar cell click
            const dateStr = target.getAttribute('data-date');
            if (dateStr) {
                const weather = getWeatherForDate(dateStr);
                showWeatherModal(dateStr, weather);
            }
        }
    }, true); // Use capture to intercept before calendar handles it (optional but safer)

    // Edit Modal Listeners
    if (editModal) {
        closeEditBtn.addEventListener('click', hideEditModal);
        editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitEdit();
        });
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) hideEditModal();
        });
    }

    // Delete Modal Listeners
    if (deleteModal) {
        closeDeleteBtn.addEventListener('click', hideDeleteModal);
        confirmDeleteBtn.addEventListener('click', confirmDelete);
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) hideDeleteModal();
        });
    }


    // -- Functions --

    function renderPlantList() {
        plantListEl.innerHTML = '';

        if (state.plants.length === 0) {
            plantListEl.innerHTML = '<li class="text-center text-gray-500 py-4 text-sm">No plants added yet.</li>';
            return;
        }

        state.plants.forEach(plant => {
            const sowingLabel = plant.sowingMethod === 'indoor' ? 'Indoor Start' : 'Direct Sow';
            const plotLabel = plant.plot ? `<span class="bg-dark-700 text-gray-400 text-[10px] px-1.5 py-0.5 rounded ml-2 border border-dark-600">${plant.plot}</span>` : '';

            // Calculate transplant date for display
            let transplantInfo = '';
            if (plant.transplantDate) {
                // Format YYYY-MM-DD to display format
                const dateObj = new Date(plant.transplantDate);
                // Fix timezone offset issue for display by treating as local date components or just appending T00:00
                const displayDate = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                transplantInfo = `<p class="text-[11px] text-garden-400 mt-1 flex items-center gap-1"><i class="fa-solid fa-arrow-right-long text-[9px]"></i> Est. Transplant: ${displayDate}</p>`;
            }

            const li = document.createElement('li');
            li.className = 'flex items-center justify-between p-3 rounded-lg bg-dark-800/50 border border-dark-700 hover:border-garden-500/30 transition-colors group cursor-pointer hover:bg-dark-800';
            li.innerHTML = `
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-garden-500/20 flex items-center justify-center text-garden-400 flex-shrink-0">
                        <i class="fa-solid fa-seedling text-xs"></i>
                    </div>
                    <div>
                        <div class="flex items-center flex-wrap gap-y-1">
                            <p class="font-medium text-white text-sm">${plant.name}</p>
                            ${plotLabel}
                        </div>
                        <p class="text-xs text-gray-500 mt-0.5">Planted: ${new Date(plant.date).toLocaleDateString()} (${sowingLabel})</p>
                        ${transplantInfo}
                    </div>
                </div>
                <!-- Stop propagation on delete/rename button so we don't trigger modal -->
                <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all z-10 relative">
                    <button class="edit-btn text-gray-500 hover:text-blue-400 p-2" data-id="${plant.id}" title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="delete-btn text-gray-500 hover:text-red-400 p-2" data-id="${plant.id}" title="Delete">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;

            // Click to open Journey
            li.addEventListener('click', (e) => {
                if (e.target.closest('.delete-btn') || e.target.closest('.edit-btn')) return;
                showJourneyModal(plant);
            });

            plantListEl.appendChild(li);
        });

        // Add Delete Listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Stop propagation handled in check above, but good practice to verify
                e.preventDefault();
                const id = Number(e.currentTarget.getAttribute('data-id'));
                openDeleteModal(id);
            });
        });

        // Add Edit Listeners
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const id = Number(e.currentTarget.getAttribute('data-id'));
                openEditModal(id);
            });
        });
    }

    function renderPlotOptions() {
        if (!plotSelect) return;

        // Update both selects
        const selects = [plotSelect];
        if (calendarFilter) {
            // Keep "All Plots"
            calendarFilter.innerHTML = '<option value="all">All Plots</option>';
            selects.push(calendarFilter);
        } else {
            plotSelect.innerHTML = '';
        }

        if (editPlotSelect) {
            editPlotSelect.innerHTML = '<option value="">(No Plot)</option>';
        }

        state.plots.forEach(plot => {
            // Plant Form Select
            const option1 = document.createElement('option');
            option1.value = plot.name;
            const dimText = (plot.length && plot.width) ? ` (${plot.length}x${plot.width} ft)` : '';
            option1.textContent = `${plot.name}${dimText}`;
            plotSelect.appendChild(option1);

            // Calendar Filter Select
            if (calendarFilter) {
                const option2 = document.createElement('option');
                option2.value = plot.name;
                option2.textContent = plot.name;
                calendarFilter.appendChild(option2);
            }

            // Edit Modal Select
            if (editPlotSelect) {
                const option3 = document.createElement('option');
                option3.value = plot.name;
                option3.textContent = `${plot.name}${dimText}`;
                editPlotSelect.appendChild(option3);
            }
        });
    }

    function openAddPlotModal() {
        newPlotName.value = '';
        newPlotLength.value = '';
        newPlotWidth.value = '';

        addPlotModal.classList.remove('hidden');
        setTimeout(() => {
            addPlotModal.classList.add('modal-show');
            addPlotModal.querySelector('div').classList.add('modal-content-show');
            newPlotName.focus();
        }, 10);
    }

    function hideAddPlotModal() {
        addPlotModal.classList.remove('modal-show');
        addPlotModal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            addPlotModal.classList.add('hidden');
        }, 300);
    }

    function saveNewPlot() {
        const name = newPlotName.value.trim();
        const len = Number(newPlotLength.value);
        const wid = Number(newPlotWidth.value);

        if (!name) {
            showToast('Please enter a plot name', 'error');
            return;
        }

        if (state.plots.some(p => p.name.toLowerCase() === name.toLowerCase())) {
            showToast('Plot name already exists', 'error');
            return;
        }

        const newPlot = {
            name: name,
            length: len || 0,
            width: wid || 0
        };

        state.plots.push(newPlot);
        localStorage.setItem('garden_plots', JSON.stringify(state.plots));

        renderPlotOptions();
        plotSelect.value = name;
        showToast(`Added plot: ${name}`);
        hideAddPlotModal();
    }

    function getEstTransplantDate(name, plantingDateStr) {
        // Simple logic mirroring generateSchedule
        const lowerName = name.toLowerCase();
        let days = null;

        if (lowerName.includes('tomato')) days = 42; // 6 weeks
        else if (lowerName.includes('basil')) days = 28; // 4 weeks
        else if (lowerName.includes('pepper')) days = 56; // 8 weeks

        if (!days) return null;

        const date = new Date(plantingDateStr);
        date.setDate(date.getDate() + days);
        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }

    function openEditModal(id) {
        const plant = state.plants.find(p => p.id === id);
        if (!plant) return;

        editIdInput.value = id;
        editNameInput.value = plant.name;
        if (editPlotSelect) {
            editPlotSelect.value = plant.plot || '';
        }

        editModal.classList.remove('hidden');
        setTimeout(() => {
            editModal.classList.add('modal-show');
            editModal.querySelector('div').classList.add('modal-content-show');
            editNameInput.focus();
        }, 10);
    }

    function hideEditModal() {
        editModal.classList.remove('modal-show');
        editModal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            editModal.classList.add('hidden');
        }, 300);
    }

    function submitEdit() {
        const id = Number(editIdInput.value);
        const newName = editNameInput.value.trim();
        const newPlot = editPlotSelect ? editPlotSelect.value : '';

        const plant = state.plants.find(p => p.id === id);
        if (!plant || !newName) {
            hideEditModal();
            return;
        }

        const hasChanges = newName !== plant.name || newPlot !== (plant.plot || '');
        if (!hasChanges) {
            hideEditModal();
            return;
        }

        plant.name = newName;
        plant.plot = newPlot;

        // Rebuild events
        state.events = [];
        state.plants.forEach(p => {
            state.events.push(...generateSchedule(p.id, p.name, p.date, p.sowingMethod, p.plot));
        });

        localStorage.setItem('garden_plants', JSON.stringify(state.plants));
        localStorage.setItem('garden_events', JSON.stringify(state.events));

        // Refresh UI
        calendar.removeAllEvents();
        // Re-apply filter
        const currentFilter = calendarFilter ? calendarFilter.value : 'all';
        const filteredEvents = currentFilter === 'all'
            ? state.events
            : state.events.filter(evt => evt.extendedProps.plot === currentFilter);

        filteredEvents.forEach(evt => calendar.addEvent(evt));
        renderPlantList();

        showToast(`Updated ${newName}`);
        hideEditModal();
    }

    function openDeleteModal(id) {
        deleteIdInput.value = id;
        deleteModal.classList.remove('hidden');
        setTimeout(() => {
            deleteModal.classList.add('modal-show');
            deleteModal.querySelector('div').classList.add('modal-content-show');
        }, 10);
    }

    function hideDeleteModal() {
        deleteModal.classList.remove('modal-show');
        deleteModal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            deleteModal.classList.add('hidden');
        }, 300);
    }

    function confirmDelete() {
        const id = Number(deleteIdInput.value);
        if (!id) return;

        state.plants = state.plants.filter(p => p.id !== id);

        // Rebuild events
        state.events = [];
        state.plants.forEach(p => {
            state.events.push(...generateSchedule(p.id, p.name, p.date, p.sowingMethod, p.plot));
        });

        localStorage.setItem('garden_plants', JSON.stringify(state.plants));
        localStorage.setItem('garden_events', JSON.stringify(state.events));

        window.location.reload();
    }

    function renderWeather() {
        const weather = getMockWeather();
        weatherWidget.innerHTML = `
            <div class="flex flex-col items-end leading-tight mr-2">
                <span class="font-bold text-xs text-garden-200">${state.location.city}</span>
                <span class="text-[10px] text-gray-400">${state.location.zipcode}</span>
            </div>
            <i class="fa-solid ${weather.icon} text-yellow-400 text-lg"></i>
            <span class="font-medium">${weather.temp}°F</span>
            <span class="text-gray-400 hidden sm:inline">| ${weather.condition}</span>
        `;
    }

    function showModal(event) {
        modalTitle.textContent = event.title;
        modalDate.textContent = event.start.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        modalBody.innerHTML = `<p>${event.extendedProps.description || 'No description available.'}</p>`;

        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.add('modal-show');
            modal.querySelector('div').classList.add('modal-content-show');
        }, 10);
    }

    function hideModal() {
        modal.classList.remove('modal-show');
        modal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    function showJourneyModal(plant) {
        if (!journeyModal) return;

        journeyTitle.textContent = `${plant.name} Journey`;

        // Filter events for this plant
        // We look for plantId match or title partial match for backward compatibility/robustness
        const plantEvents = state.events.filter(e => {
            return (e.extendedProps && e.extendedProps.plantId === plant.id) ||
                (e.title && e.title.toLowerCase().includes(plant.name.toLowerCase()));
        }).sort((a, b) => new Date(a.start) - new Date(b.start));

        journeyBody.innerHTML = '';

        if (plantEvents.length === 0) {
            journeyBody.innerHTML = '<p class="text-gray-500 text-center py-8">No scheduled events found for this plant.</p>';
        } else {
            // Create a nice vertical timeline
            plantEvents.forEach((event, index) => {
                const date = new Date(event.start);
                const isFirst = index === 0;
                const isLast = index === plantEvents.length - 1;

                const item = document.createElement('div');
                item.className = 'flex gap-4 relative';

                // Vertical Line
                if (!isLast) {
                    item.innerHTML += `<div class="absolute left-[19px] top-10 bottom-[-30px] w-0.5 bg-dark-700"></div>`;
                }

                // Icon styling
                let iconClass = 'bg-dark-700 text-gray-400 border-dark-600';
                let icon = 'fa-circle';

                const type = event.extendedProps.type;
                if (type === 'plant') {
                    iconClass = 'bg-garden-500 text-white shadow-lg shadow-garden-500/40 border-garden-400';
                    icon = 'fa-seedling';
                } else if (type === 'water') {
                    iconClass = 'bg-blue-500/20 text-blue-400 border-blue-500/50';
                    icon = 'fa-droplet';
                } else if (type === 'trim') {
                    iconClass = 'bg-orange-500/20 text-orange-400 border-orange-500/50';
                    icon = 'fa-scissors';
                } else if (type === 'harvest') {
                    iconClass = 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/40 border-yellow-400';
                    icon = 'fa-basket-shopping';
                }

                item.innerHTML += `
                    <div class="relative z-10 flex-shrink-0 w-10 h-10 rounded-full ${iconClass} flex items-center justify-center border-2">
                        <i class="fa-solid ${icon} text-sm"></i>
                    </div>
                    <div class="pb-4 pt-1">
                        <p class="text-xs text-garden-400 font-medium mb-0.5">${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        <h4 class="text-white font-bold text-base bg-dark-800/50 inline-block px-2 py-0.5 rounded-md">${event.title}</h4>
                        <p class="text-gray-400 text-sm mt-2 leading-relaxed bg-dark-800/30 p-3 rounded-lg border border-dark-700/50">
                            ${event.extendedProps.description || ''}
                        </p>
                    </div>
                `;
                journeyBody.appendChild(item);
            });
        }

        journeyModal.classList.remove('hidden');
        setTimeout(() => {
            journeyModal.classList.add('modal-show');
            journeyModal.querySelector('div').classList.add('modal-content-show');
        }, 10);
    }

    function hideJourneyModal() {
        if (!journeyModal) return;
        journeyModal.classList.remove('modal-show');
        journeyModal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            journeyModal.classList.add('hidden');
        }, 300);
    }

    function showWeatherModal(dateStr, weather) {
        if (!weather || !weatherModal) return;

        // Date Formatting
        // Fix date object parsing so it doesn't shift timezones
        const dateParts = dateStr.split('-');
        const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

        weatherModalDate.textContent = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

        // Update Content
        weatherModalIcon.className = `fa-solid ${weather.icon} text-6xl ${weather.color.replace('text-', 'text-')} mb-4 drop-shadow-lg`;
        // Mapping text color to drop shadow color if needed, simplified for now
        weatherModalTemp.textContent = weather.temp;

        // Map condition text based on icon for now or add to data
        let condition = 'Sunny';
        if (weather.icon.includes('cloud-sun')) condition = 'Partly Cloudy';
        else if (weather.icon.includes('cloud-rain')) condition = 'Rainy';
        else if (weather.icon.includes('bolt')) condition = 'Stormy';
        else if (weather.icon.includes('cloud')) condition = 'Cloudy';
        weatherModalCondition.textContent = condition;

        weatherModalWind.textContent = weather.wind;
        weatherModalHumidity.textContent = weather.humidity;
        weatherModalDesc.textContent = weather.desc;

        weatherModal.classList.remove('hidden');
        setTimeout(() => {
            weatherModal.classList.add('modal-show');
            weatherModal.querySelector('div').classList.add('modal-content-show');
        }, 10);
    }

    function hideWeatherModal() {
        if (!weatherModal) return;
        weatherModal.classList.remove('modal-show');
        weatherModal.querySelector('div').classList.remove('modal-content-show');
        setTimeout(() => {
            weatherModal.classList.add('hidden');
        }, 300);
    }

    function showToast(msg, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');

        toastMsg.textContent = msg;
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';

        setTimeout(() => {
            toast.style.transform = 'translateY(5rem)';
            toast.style.opacity = '0';
        }, 3000);
    }

    function addChatMessage(text, sender, isLoading = false) {
        const id = 'msg-' + Date.now();
        const div = document.createElement('div');
        const isUser = sender === 'user';

        div.id = id;
        div.className = isUser
            ? 'bg-garden-600/20 text-white p-3 rounded-lg rounded-tr-none ml-auto max-w-[85%]'
            : 'bg-dark-800/50 text-gray-300 p-3 rounded-lg rounded-tl-none mr-auto max-w-[85%]';

        if (isLoading) {
            div.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-purple-400"></i>';
        } else {
            div.textContent = text;
        }

        chatHistory.appendChild(div);
        chatHistory.scrollTop = chatHistory.scrollHeight;
        return id;
    }
});
