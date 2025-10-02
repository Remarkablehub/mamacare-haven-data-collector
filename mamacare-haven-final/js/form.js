// Dynamic form generation and management
class FormManager {
    constructor() {
        this.schema = null;
        this.currentData = {};
        this.photos = [];
        this.gpsLocation = null;
        this.init();
    }

    async init() {
        try {
            // Load form schema
            const response = await fetch('data/schema.json');
            this.schema = await response.json();
            this.generateForm();
        } catch (error) {
            console.error('Error loading form schema:', error);
            this.showMessage('Error loading form configuration', 'error');
        }
    }

    generateForm() {
        const container = document.getElementById('formContainer');
        if (!container || !this.schema) return;

        container.innerHTML = '';

        this.schema.questions.forEach(question => {
            const fieldElement = this.createFormField(question);
            // make some fields half width
            if (['facility_name','facility_type','contact_person','staff_numbers'].includes(question.id)) {
                fieldElement.classList.add('col-md-6');
            } else {
                fieldElement.classList.add('col-12');
            }
            container.appendChild(fieldElement);
        });

        // Set up form submission
        this.setupFormSubmission();
    }

    createFormField(question) {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'form-group';
        fieldDiv.setAttribute('data-field-id', question.id);

        const label = document.createElement('label');
        label.className = `form-label ${question.required ? 'required' : ''}`;
        label.textContent = question.label;
        label.setAttribute('for', question.id);
        fieldDiv.appendChild(label);

        let inputElement;

        switch (question.type) {
            case 'text':
            case 'number':
                inputElement = this.createTextInput(question);
                break;
            case 'textarea':
                inputElement = this.createTextarea(question);
                break;
            case 'select':
                inputElement = this.createSelect(question);
                break;
            case 'checkbox':
                inputElement = this.createCheckboxGroup(question);
                break;
            case 'radio':
                inputElement = this.createRadioGroup(question);
                break;
            case 'file':
                inputElement = this.createFileInput(question);
                break;
            case 'location':
                inputElement = this.createLocationInput(question);
                break;
            default:
                inputElement = this.createTextInput(question);
        }

        fieldDiv.appendChild(inputElement);
        return fieldDiv;
    }

    createTextInput(question) {
        const input = document.createElement('input');
        input.type = question.type === 'number' ? 'number' : 'text';
        input.id = question.id;
        input.name = question.id;
        input.className = 'form-control';
        input.required = question.required;
        
        input.addEventListener('change', (e) => {
            this.updateData(question.id, e.target.value);
        });

        return input;
    }

    createTextarea(question) {
        const textarea = document.createElement('textarea');
        textarea.id = question.id;
        textarea.name = question.id;
        textarea.className = 'form-control';
        textarea.required = question.required;
        textarea.rows = 4;

        textarea.addEventListener('change', (e) => {
            this.updateData(question.id, e.target.value);
        });

        return textarea;
    }

    createSelect(question) {
        const select = document.createElement('select');
        select.id = question.id;
        select.name = question.id;
        select.className = 'form-select';
        select.required = question.required;

        // Add default option
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Select an option...';
        select.appendChild(defaultOption);

        // Add options
        question.options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option;
            optionElement.textContent = option;
            select.appendChild(optionElement);
        });

        select.addEventListener('change', (e) => {
            this.updateData(question.id, e.target.value);
        });

        return select;
    }

    createCheckboxGroup(question) {
        const container = document.createElement('div');
        container.className = 'd-flex flex-wrap gap-2';

        question.options.forEach(option => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'form-check';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'form-check-input';
            checkbox.id = `${question.id}_${option.replace(/\s+/g, '_')}`;
            checkbox.name = question.id;
            checkbox.value = option;

            const label = document.createElement('label');
            label.className = 'form-check-label';
            label.setAttribute('for', checkbox.id);
            label.textContent = option;

            checkbox.addEventListener('change', () => {
                this.updateCheckboxData(question.id);
            });

            itemDiv.appendChild(checkbox);
            itemDiv.appendChild(label);
            container.appendChild(itemDiv);
        });

        return container;
    }

    createRadioGroup(question) {
        const container = document.createElement('div');
        container.className = 'd-flex gap-2 flex-wrap';

        question.options.forEach(option => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'form-check form-check-inline';

            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.className = 'form-check-input';
            radio.id = `${question.id}_${option.replace(/\s+/g, '_')}`;
            radio.name = question.id;
            radio.value = option;
            radio.required = question.required;

            const label = document.createElement('label');
            label.className = 'form-check-label';
            label.setAttribute('for', radio.id);
            label.textContent = option;

            radio.addEventListener('change', (e) => {
                this.updateData(question.id, e.target.value);
            });

            itemDiv.appendChild(radio);
            itemDiv.appendChild(label);
            container.appendChild(itemDiv);
        });

        return container;
    }

    createFileInput(question) {
        const container = document.createElement('div');
        container.className = 'file-input-container';

        const fileDiv = document.createElement('div');
        fileDiv.className = 'mb-2';

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.id = question.id;
        fileInput.name = question.id;
        fileInput.multiple = question.multiple;
        fileInput.accept = question.accept ? question.accept.join(',') : 'image/*';
        fileInput.className = 'form-control';

        const fileLabel = document.createElement('label');
        fileLabel.setAttribute('for', question.id);
        fileLabel.innerHTML = '📷 Click to upload photos<br><small>Multiple photos allowed</small>';

        fileInput.addEventListener('change', (e) => {
            this.handleFileUpload(e, question.id);
        });

        fileDiv.appendChild(fileInput);
        fileDiv.appendChild(fileLabel);
        container.appendChild(fileDiv);

        // Photo preview container
        const previewDiv = document.createElement('div');
        previewDiv.id = `${question.id}_preview`;
        previewDiv.className = 'photo-preview';
        container.appendChild(previewDiv);

        return container;
    }

    createLocationInput(question) {
        const container = document.createElement('div');
        container.className = 'gps-container';

        const coordsDiv = document.createElement('div');
        coordsDiv.className = 'd-flex gap-2 mb-2';

        const latInput = document.createElement('input');
        latInput.type = 'text';
        latInput.id = `${question.id}_lat`;
        latInput.className = 'form-control';
        latInput.placeholder = 'Latitude';
        latInput.readonly = true;

        const lonInput = document.createElement('input');
        lonInput.type = 'text';
        lonInput.id = `${question.id}_lon`;
        lonInput.className = 'form-control';
        lonInput.placeholder = 'Longitude';
        lonInput.readonly = true;

        const gpsButton = document.createElement('button');
        gpsButton.type = 'button';
        gpsButton.className = 'btn btn-outline-secondary';
        gpsButton.textContent = 'Get GPS Location';
        gpsButton.addEventListener('click', () => this.getGPSLocation(question.id));

        const statusDiv = document.createElement('div');
        statusDiv.id = `${question.id}_status`;
        statusDiv.className = 'gps-status small text-muted mt-1';

        coordsDiv.appendChild(latInput);
        coordsDiv.appendChild(lonInput);
        container.appendChild(coordsDiv);
        container.appendChild(gpsButton);
        container.appendChild(statusDiv);

        return container;
    }

    updateData(fieldId, value) {
        this.currentData[fieldId] = value;
    }

    updateCheckboxData(fieldId) {
        const checkboxes = document.querySelectorAll(`input[name="${fieldId}"]:checked`);
        const values = Array.from(checkboxes).map(cb => cb.value);
        this.currentData[fieldId] = values;
    }

    async handleFileUpload(event, fieldId) {
        const files = Array.from(event.target.files);
        const previewContainer = document.getElementById(`${fieldId}_preview`);
        
        for (const file of files) {
            if (file.type.startsWith('image/')) {
                try {
                    const base64 = await this.fileToBase64(file);
                    this.photos.push({
                        name: file.name,
                        data: base64,
                        type: file.type,
                        size: file.size
                    });

                    // Create preview
                    this.createPhotoPreview(file, base64, previewContainer);
                } catch (error) {
                    console.error('Error processing file:', error);
                }
            }
        }

        this.currentData[fieldId] = this.photos;
        this.showMessage(translationManager.translate('photos_uploaded'), 'success');
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    }

    createPhotoPreview(file, base64, container) {
        const photoDiv = document.createElement('div');
        photoDiv.className = 'photo-item';

        const img = document.createElement('img');
        img.src = base64;
        img.alt = file.name;

        const removeBtn = document.createElement('button');
        removeBtn.className = 'photo-remove';
        removeBtn.innerHTML = '×';
        removeBtn.addEventListener('click', () => {
            this.removePhoto(file.name, photoDiv);
        });

        photoDiv.appendChild(img);
        photoDiv.appendChild(removeBtn);
        container.appendChild(photoDiv);
    }

    removePhoto(fileName, previewElement) {
        this.photos = this.photos.filter(photo => photo.name !== fileName);
        previewElement.remove();
        this.currentData.photos = this.photos;
    }

    getGPSLocation(fieldId) {
        const button = document.querySelector('.btn.btn-outline-secondary') || document.querySelector('.gps-button');
        const status = document.getElementById(`${fieldId}_status`);
        const latInput = document.getElementById(`${fieldId}_lat`);
        const lonInput = document.getElementById(`${fieldId}_lon`);

        if (!navigator.geolocation) {
            status.textContent = 'Geolocation is not supported by this browser.';
            return;
        }

        button.disabled = true;
        button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Getting...';
        status.textContent = 'Requesting location...';

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                
                latInput.value = lat.toFixed(6);
                lonInput.value = lon.toFixed(6);
                
                this.gpsLocation = { latitude: lat, longitude: lon };
                this.currentData[fieldId] = this.gpsLocation;
                
                status.textContent = translationManager.translate('location_obtained');
                button.disabled = false;
                button.textContent = 'Update Location';
            },
            (error) => {
                let errorMessage = translationManager.translate('location_error');
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location access denied by user.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information is unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out.';
                        break;
                }
                status.textContent = errorMessage;
                button.disabled = false;
                button.textContent = 'Try Again';
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    }

    setupFormSubmission() {
        const form = document.getElementById('dataForm');
        const saveButton = document.getElementById('saveButton');

        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitForm();
            });
        }

        if (saveButton) {
            saveButton.addEventListener('click', () => {
                this.saveDraft();
            });
        }
    }

    validateForm() {
        const errors = [];
        
        if (!this.schema) return errors;

        this.schema.questions.forEach(question => {
            if (question.required) {
                const value = this.currentData[question.id];
                
                if (!value || (Array.isArray(value) && value.length === 0) || 
                    (typeof value === 'string' && value.trim() === '')) {
                    errors.push(`${question.label} is required`);
                }
            }
        });

        return errors;
    }

    async submitForm() {
        const errors = this.validateForm();
        
        if (errors.length > 0) {
            this.showMessage(`Please fix the following errors:\\n${errors.join('\\n')}`, 'danger');
            return;
        }

        try {
            const facilityId = await dataStorage.saveFacility(this.currentData);
            this.showMessage(translationManager.translate('data_submitted'), 'success');
            this.resetForm();
        } catch (error) {
            console.error('Error submitting form:', error);
            this.showMessage('Error submitting data. Please try again.', 'danger');
        }
    }

    async saveDraft() {
        try {
            const facilityId = await dataStorage.saveFacility({
                ...this.currentData,
                isDraft: true
            });
            this.showMessage(translationManager.translate('data_saved'), 'success');
        } catch (error) {
            console.error('Error saving draft:', error);
            this.showMessage('Error saving draft. Please try again.', 'danger');
        }
    }

    resetForm() {
        this.currentData = {};
        this.photos = [];
        this.gpsLocation = null;
        
        // Reset form fields
        const form = document.getElementById('dataForm');
        if (form) {
            form.reset();
        }
        
        // Clear photo previews
        const previews = document.querySelectorAll('.photo-preview');
        previews.forEach(preview => preview.innerHTML = '');
        
        // Clear GPS fields
        const gpsInputs = document.querySelectorAll('[id$="_lat"], [id$="_lon"]');
        gpsInputs.forEach(input => input.value = '');
        
        // Clear status messages
        const statusElements = document.querySelectorAll('.gps-status');
        statusElements.forEach(status => status.textContent = '');
    }

    showMessage(message, type = 'info') {
        const container = document.getElementById('statusMessages');
        if (!container) return;

        const alert = document.createElement('div');
        alert.className = `alert alert-${type} mt-2`;
        alert.role = 'alert';
        alert.textContent = message;

        container.appendChild(alert);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.parentNode.removeChild(alert);
            }
        }, 5000);
    }
}

// Initialize form manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const formManager = new FormManager();
});
