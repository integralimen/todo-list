const selectors = {
    form: '[data-js-login-form]',
    username: '[data-js-login-username]',
    usernameError: '[data-js-login-username-error]',
    password: '[data-js-login-password]',
    passwordError: '[data-js-login-password-error]',
    submitButton: 'button[type="submit"]',
    status: '[data-js-login-status]',
}

const pocketBaseUrl = 'http://127.0.0.1:8090'
const usersCollection = 'TODO_users'
const authStorageKey = 'todo-auth'

const formElement = document.querySelector(selectors.form)
const usernameElement = formElement.querySelector(selectors.username)
const usernameErrorElement = formElement.querySelector(selectors.usernameError)
const passwordElement = formElement.querySelector(selectors.password)
const passwordErrorElement = formElement.querySelector(selectors.passwordError)
const submitButtonElement = formElement.querySelector(selectors.submitButton)
const statusElement = formElement.querySelector(selectors.status)

const getStoredAuth = () => {
    try {
        return JSON.parse(localStorage.getItem(authStorageKey))
    } catch {
        localStorage.removeItem(authStorageKey)
        return null
    }
}

const saveAuth = ({ token, record }) => {
    localStorage.setItem(
        authStorageKey,
        JSON.stringify({ token, user: record })
    )
}

const restoreSession = async () => {
    const authData = getStoredAuth()

    if (!authData?.token) {
        return
    }

    try {
        const response = await fetch(
            `${pocketBaseUrl}/api/collections/${usersCollection}/auth-refresh`,
            {
                method: 'POST',
                headers: {
                    Authorization: authData.token,
                },
            }
        )

        if (!response.ok) {
            localStorage.removeItem(authStorageKey)
            return
        }

        const result = await response.json()
        saveAuth(result)
        window.location.replace('./todo.html')
    } catch {
        statusElement.textContent =
            'Cannot connect to PocketBase. Check that the server is running.'
    }
}

const fieldElements = new Map([
    [usernameElement, usernameErrorElement],
    [passwordElement, passwordErrorElement],
])

const setFieldError = (inputElement, errorElement, message) => {
    inputElement.classList.add('is-invalid')
    inputElement.setAttribute('aria-invalid', 'true')
    errorElement.textContent = message
}

const clearFieldError = (inputElement, errorElement) => {
    inputElement.classList.remove('is-invalid')
    inputElement.removeAttribute('aria-invalid')
    errorElement.textContent = ''
}

const validateForm = () => {
    fieldElements.forEach((errorElement, inputElement) => {
        clearFieldError(inputElement, errorElement)
    })

    const invalidFields = []

    if (!usernameElement.value.trim()) {
        setFieldError(
            usernameElement,
            usernameErrorElement,
            'Enter your username'
        )
        invalidFields.push(usernameElement)
    }

    if (!passwordElement.value) {
        setFieldError(
            passwordElement,
            passwordErrorElement,
            'Enter your password'
        )
        invalidFields.push(passwordElement)
    }

    invalidFields[0]?.focus()

    return invalidFields.length === 0
}

formElement.addEventListener('submit', async (event) => {
    event.preventDefault()

    if (!validateForm()) {
        return
    }

    submitButtonElement.disabled = true
    formElement.setAttribute('aria-busy', 'true')
    statusElement.textContent = 'Signing in...'

    try {
        const response = await fetch(
            `${pocketBaseUrl}/api/collections/${usersCollection}/auth-with-password`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    identity: usernameElement.value.trim(),
                    password: passwordElement.value,
                }),
            }
        )

        const result = await response.json()

        if (!response.ok) {
            throw new Error('Invalid username or password')
        }

        saveAuth(result)
        window.location.replace('./todo.html')
    } catch (error) {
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
        clearFieldError(event.target, errorElement)
    }

    statusElement.textContent = ''
})

const pageError = new URLSearchParams(window.location.search).get('error')

if (pageError === 'server') {
    statusElement.textContent =
        'Cannot connect to PocketBase. Check that the server is running.'
}

restoreSession()
