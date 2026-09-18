const selectors = {
    form: '[data-js-register-form]',
    username: '[data-js-register-username]',
    usernameError: '[data-js-register-username-error]',
    password: '[data-js-register-password]',
    passwordError: '[data-js-register-password-error]',
    passwordConfirmation: '[data-js-register-password-confirmation]',
    passwordConfirmationError:
        '[data-js-register-password-confirmation-error]',
    submitButton: 'button[type="submit"]',
    status: '[data-js-register-status]',
}

const pocketBaseUrl = 'http://127.0.0.1:8090'
const usersCollection = 'TODO_users'

const formElement = document.querySelector(selectors.form)
const usernameElement = formElement.querySelector(selectors.username)
const usernameErrorElement = formElement.querySelector(selectors.usernameError)
const passwordElement = formElement.querySelector(selectors.password)
const passwordErrorElement = formElement.querySelector(selectors.passwordError)
const passwordConfirmationElement = formElement.querySelector(
    selectors.passwordConfirmation
)
const passwordConfirmationErrorElement = formElement.querySelector(
    selectors.passwordConfirmationError
)
const submitButtonElement = formElement.querySelector(selectors.submitButton)
const statusElement = formElement.querySelector(selectors.status)

const fieldElements = new Map([
    [usernameElement, usernameErrorElement],
    [passwordElement, passwordErrorElement],
    [passwordConfirmationElement, passwordConfirmationErrorElement],
])

const setFieldState = (inputElement, errorElement, message = '') => {
    const hasError = Boolean(message)

    inputElement.classList.toggle('is-invalid', hasError)
    inputElement.classList.toggle('is-valid', !hasError)
    inputElement.setAttribute('aria-invalid', String(hasError))
    errorElement.textContent = message
}

const clearFieldState = (inputElement, errorElement) => {
    inputElement.classList.remove('is-invalid', 'is-valid')
    inputElement.removeAttribute('aria-invalid')
    errorElement.textContent = ''
}

const getUsernameError = () => {
    const username = usernameElement.value.trim()

    if (!username) {
        return 'Enter a username'
    }

    if (username.length < 3) {
        return 'Use at least 3 characters'
    }

    if (username.length > 20) {
        return 'Use no more than 20 characters'
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return 'Use only letters, numbers and underscore'
    }

    return ''
}

const getPasswordError = () => {
    const password = passwordElement.value

    if (!password) {
        return 'Enter a password'
    }

    if (password.length < 8) {
        return 'Use at least 8 characters'
    }

    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        return 'Add at least one letter and one number'
    }

    return ''
}

const getPasswordConfirmationError = () => {
    const passwordConfirmation = passwordConfirmationElement.value

    if (!passwordConfirmation) {
        return 'Repeat the password'
    }

    if (passwordConfirmation !== passwordElement.value) {
        return 'Passwords do not match'
    }

    return ''
}

const validateForm = () => {
    const fields = [
        [usernameElement, usernameErrorElement, getUsernameError()],
        [passwordElement, passwordErrorElement, getPasswordError()],
        [
            passwordConfirmationElement,
            passwordConfirmationErrorElement,
            getPasswordConfirmationError(),
        ],
    ]

    fields.forEach(([inputElement, errorElement, message]) => {
        setFieldState(inputElement, errorElement, message)
    })

    const firstInvalidField = fields.find(([, , message]) => message)?.[0]
    firstInvalidField?.focus()

    return !firstInvalidField
}

formElement.addEventListener('submit', async (event) => {
    event.preventDefault()

    if (!validateForm()) {
        return
    }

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

formElement.addEventListener('input', (event) => {
    const errorElement = fieldElements.get(event.target)

    if (errorElement) {
        clearFieldState(event.target, errorElement)
    }

    statusElement.classList.remove('is-error')
    statusElement.textContent = ''
})
