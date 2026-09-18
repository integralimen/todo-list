const selectors = {
    form: '[data-js-register-form]',
    username: '[data-js-register-username]',
    password: '[data-js-register-password]',
    passwordConfirmation: '[data-js-register-password-confirmation]',
    submitButton: 'button[type="submit"]',
    status: '[data-js-register-status]',
}

const pocketBaseUrl = 'http://127.0.0.1:8090'
const usersCollection = 'TODO_users'

const formElement = document.querySelector(selectors.form)
const usernameElement = formElement.querySelector(selectors.username)
const passwordElement = formElement.querySelector(selectors.password)
const passwordConfirmationElement = formElement.querySelector(
    selectors.passwordConfirmation
)
const submitButtonElement = formElement.querySelector(selectors.submitButton)
const statusElement = formElement.querySelector(selectors.status)

const validation = new window.JustValidate(formElement, {
    errorFieldCssClass: 'is-invalid',
    successFieldCssClass: 'is-valid',
    errorLabelCssClass: 'register__error',
    focusInvalidField: true,
})

validation
    .addField(usernameElement, [
        {
            rule: 'required',
            errorMessage: 'Enter a username',
        },
        {
            rule: 'minLength',
            value: 3,
            errorMessage: 'Use at least 3 characters',
        },
        {
            rule: 'maxLength',
            value: 20,
            errorMessage: 'Use no more than 20 characters',
        },
        {
            validator: (value) =>
                value.length === 0 || /^[a-zA-Z0-9_]+$/.test(value),
            errorMessage: 'Use only letters, numbers and underscore',
        },
    ])
    .addField(passwordElement, [
        {
            rule: 'required',
            errorMessage: 'Enter a password',
        },
        {
            rule: 'minLength',
            value: 8,
            errorMessage: 'Use at least 8 characters',
        },
        {
            validator: (value) =>
                value.length === 0 || (/[a-zA-Z]/.test(value) && /\d/.test(value)),
            errorMessage: 'Add at least one letter and one number',
        },
    ])
    .addField(passwordConfirmationElement, [
        {
            rule: 'required',
            errorMessage: 'Repeat the password',
        },
        {
            validator: (value) =>
                value.length === 0 || value === passwordElement.value,
            errorMessage: 'Passwords do not match',
        },
    ])
    .onSuccess(async (event) => {
        event.preventDefault()

        const username = usernameElement.value.trim()
        const registrationData = {
            username,
            password: passwordElement.value,
            passwordConfirm: passwordConfirmationElement.value,
        }

        submitButtonElement.disabled = true
        formElement.setAttribute('aria-busy', 'true')
        statusElement.classList.remove('is-error')
        statusElement.textContent = 'Creating account...'

        try {
            const response = await fetch(
                `${pocketBaseUrl}/api/collections/${usersCollection}/records`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(registrationData),
                }
            )

            const result = await response.json()

            if (!response.ok) {
                const fieldErrors = Object.entries(result.data ?? {})
                    .map(([fieldName, { message }]) =>
                        message ? `${fieldName}: ${message}` : ''
                    )
                    .filter(Boolean)

                throw new Error(
                    fieldErrors[0] ??
                    result.message ??
                    'Could not create the account'
                )
            }

            statusElement.textContent = `Account ${result.username} was created`
        } catch (error) {
            statusElement.classList.add('is-error')
            statusElement.textContent =
                error instanceof TypeError
                    ? 'Cannot connect to PocketBase. Check that the server is running.'
                    : error.message
        } finally {
            submitButtonElement.disabled = false
            formElement.removeAttribute('aria-busy')
        }
    })

formElement.addEventListener('input', () => {
    statusElement.classList.remove('is-error')
    statusElement.textContent = ''
})
