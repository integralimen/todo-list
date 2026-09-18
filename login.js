const selectors = {
    form: '[data-js-login-form]',
    username: '[data-js-login-username]',
    password: '[data-js-login-password]',
    submitButton: 'button[type="submit"]',
    status: '[data-js-login-status]',
}

const pocketBaseUrl = 'http://127.0.0.1:8090'
const usersCollection = 'TODO_users'
const authStorageKey = 'todo-auth'

const formElement = document.querySelector(selectors.form)
const usernameElement = formElement.querySelector(selectors.username)
const passwordElement = formElement.querySelector(selectors.password)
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

const validation = new window.JustValidate(formElement, {
    errorFieldCssClass: 'is-invalid',
    errorLabelCssClass: 'login__error',
    focusInvalidField: true,
})

validation
    .addField(usernameElement, [
        {
            rule: 'required',
            errorMessage: 'Enter your username',
        },
    ])
    .addField(passwordElement, [
        {
            rule: 'required',
            errorMessage: 'Enter your password',
        },
    ])
    .onSuccess(async (event) => {
        event.preventDefault()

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

formElement.addEventListener('input', () => {
    statusElement.textContent = ''
})

const pageError = new URLSearchParams(window.location.search).get('error')

if (pageError === 'server') {
    statusElement.textContent =
        'Cannot connect to PocketBase. Check that the server is running.'
}

restoreSession()
