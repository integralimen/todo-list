class Todo {
    selectors = {
        root: '[data-js-todo]',
        newTaskForm: '[data-js-todo-new-task-form]',
        newTaskInput: '[data-js-todo-new-task-input]',
        searchTaskForm: '[data-js-todo-search-task-form]',
        searchTaskInput: '[data-js-todo-search-task-input]',
        totalTasks: '[data-js-todo-total-tasks]',
        deleteAllButton: '[data-js-todo-delete-all-button]',
        list: '[data-js-todo-list]',
        item: '[data-js-todo-item]',
        itemCheckbox: '[data-js-todo-item-checkbox]',
        itemLabel: '[data-js-todo-item-label]',
        itemDeleteButton: '[data-js-todo-item-delete-button]',
        emptyMessage: '[data-js-todo-empty-message]',
        serverError: '[data-js-todo-server-error]',
    }



    stateClasses = {
        isVisible: 'is-visible',
        isDisappearing: 'is-disappearing'
    }


    tasksCollection = 'TODO_tasks'


    constructor(user, authToken) {
        this.user = user
        this.authToken = authToken
        this.rootElement = document.querySelector(this.selectors.root)
        this.newTaskFormElement = this.rootElement.querySelector(this.selectors.newTaskForm)
        this.newTaskInputElement = this.rootElement.querySelector(this.selectors.newTaskInput)
        this.searchTaskFormElement = this.rootElement.querySelector(this.selectors.searchTaskForm)
        this.searchTaskInputElement = this.rootElement.querySelector(this.selectors.searchTaskInput)
        this.totalTasksElement = this.rootElement.querySelector(this.selectors.totalTasks)
        this.deleteAllButtonElement = this.rootElement.querySelector(this.selectors.deleteAllButton)
        this.listElement = this.rootElement.querySelector(this.selectors.list)
        this.emptyMessageElement = this.rootElement.querySelector(this.selectors.emptyMessage)
        this.serverErrorElement = this.rootElement.querySelector(this.selectors.serverError)
        this.state = {
            items: [],
            searchQuery: '',
        }
        this.render()
        this.bindEvents()
        this.loadItems()
    }


    async request(path, options = {}) {
        const response = await fetch(`${pocketBaseUrl}${path}`, {
            ...options,
            headers: {
                Authorization: this.authToken,
                ...options.headers,
            },
        })

        if (response.status === 401) {
            localStorage.removeItem(authStorageKey)
            window.location.replace('./index.html')
            throw new Error('Your session has expired')
        }

        const result = response.status === 204
            ? null
            : await response.json()

        if (!response.ok) {
            throw new Error(result?.message ?? 'PocketBase request failed')
        }

        return result
    }

    showError(message = '') {
        this.serverErrorElement.textContent = message
    }

    async loadItems() {
        try {
            const query = new URLSearchParams({
                perPage: '200',
                sort: 'created',
            })
            const result = await this.request(
                `/api/collections/${this.tasksCollection}/records?${query}`
            )

            this.state.items = result.items
            this.showError()
            this.render()
        } catch (error) {
            this.showError(error.message)
        }
    }

    render() {
        this.totalTasksElement.textContent = this.state.items.length

        this.deleteAllButtonElement.classList.toggle(
            this.stateClasses.isVisible,
            this.state.items.length > 0
        )


        const query = this.state.searchQuery.toLocaleLowerCase()
        const items = query
            ? this.state.items.filter(({ title }) =>
                title.toLocaleLowerCase().includes(query)
            )
            : this.state.items

        this.listElement.innerHTML = items.map(({ id, title, isChecked }) => `
            <li class="todo__item todo-item" data-js-todo-item>
                <input
                    class="todo-item__checkbox"
                    id="${id}"
                    type="checkbox"
                    ${isChecked ? 'checked' : ''}
                    data-js-todo-item-checkbox
                />
                <label
                    class="todo-item__label"
                    for="${id}"
                    data-js-todo-item-label
                >
                    ${this.escapeHTML(title)}
                </label>
                <button
                    class="todo-item__delete-button"
                    type="button"
                    aria-label="Delete"
                    title="Delete"
                    data-js-todo-item-delete-button
                    >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15 5L5 15M5 5L15 15" stroke="#757575" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
            </li>
        `).join('')


        const isEmptyFilteredItems = query.length > 0 && items.length === 0
        const isEmptyItems = this.state.items.length === 0

        this.emptyMessageElement.textContent =
            isEmptyFilteredItems ? 'Tasks not found'
                : isEmptyItems ? 'There are no tasks yet'
                    : ''
    }

    escapeHTML(value) {
        const element = document.createElement('div')
        element.textContent = value

        return element.innerHTML
    }

    async addItem(title) {
        const item = await this.request(
            `/api/collections/${this.tasksCollection}/records`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    isChecked: false,
                    owner: this.user.id,
                }),
            }
        )

        this.state.items.push(item)
    }

    async deleteItem(id) {
        await this.request(
            `/api/collections/${this.tasksCollection}/records/${encodeURIComponent(id)}`,
            {
                method: 'DELETE',
            }
        )

        this.state.items = this.state.items.filter((item) => item.id !== id)
        this.showError()
        this.render()
    }

    async toggleCheckedState(id) {
        const currentItem = this.state.items.find((item) => item.id === id)

        if (!currentItem) {
            return
        }

        const updatedItem = await this.request(
            `/api/collections/${this.tasksCollection}/records/${encodeURIComponent(id)}`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    isChecked: !currentItem.isChecked,
                }),
            }
        )

        this.state.items = this.state.items.map((item) => {
            return item.id === id ? updatedItem : item
        })
        this.showError()
        this.render()
    }

    resetFilter() {
        this.state.searchQuery = ''
        this.searchTaskInputElement.value = ''
        this.render()
    }

    onNewTaskFormSubmit = async (event) => {
        event.preventDefault()

        const newTodoItemTitle = this.newTaskInputElement.value

        if(newTodoItemTitle.trim().length > 0) {
            try {
                await this.addItem(newTodoItemTitle.trim())
                this.showError()
                this.resetFilter()
                this.newTaskInputElement.value = ''
                this.newTaskInputElement.focus()
            } catch (error) {
                this.showError(error.message)
            }
        }
    }

    onSearchTaskFormSubmit = (event) => {
        event.preventDefault()
    }

    onSearchTaskInputChange = ({ target }) => {
        this.state.searchQuery = target.value.trim()
        this.render()
    }

    onDeleteAllButtonClick = async () => {
        const isConfirmed = confirm('Are you sure you want to delete all?')

        if(isConfirmed) {
            try {
                await Promise.all(
                    this.state.items.map(({ id }) =>
                        this.request(
                            `/api/collections/${this.tasksCollection}/records/${encodeURIComponent(id)}`,
                            {
                                method: 'DELETE',
                            }
                        )
                    )
                )

                this.state.items = []
                this.showError()
                this.resetFilter()
            } catch (error) {
                this.showError(error.message)
                await this.loadItems()
            }
        }
    }

    onClick = ({ target }) => {
        const deleteButtonElement = target.closest(
            this.selectors.itemDeleteButton
        )

        if (!deleteButtonElement) {
            return
        }

        const itemElement = deleteButtonElement.closest(this.selectors.item)
        const itemCheckboxElement = itemElement.querySelector(
            this.selectors.itemCheckbox
        )

        itemElement.classList.add(this.stateClasses.isDisappearing)

        setTimeout(async () => {
            try {
                await this.deleteItem(itemCheckboxElement.id)
            } catch (error) {
                this.showError(error.message)
                this.render()
            }
        }, 400)
    }

    onChange = async ({ target }) => {
        if (target.matches(this.selectors.itemCheckbox)) {
            try {
                await this.toggleCheckedState(target.id)
            } catch (error) {
                this.showError(error.message)
                this.render()
            }
        }
    }

    bindEvents() {
        this.newTaskFormElement.addEventListener('submit', this.onNewTaskFormSubmit)
        this.searchTaskFormElement.addEventListener('submit', this.onSearchTaskFormSubmit)
        this.searchTaskInputElement.addEventListener('input', this.onSearchTaskInputChange)
        this.deleteAllButtonElement.addEventListener('click', this.onDeleteAllButtonClick)
        this.listElement.addEventListener('click', this.onClick)
        this.listElement.addEventListener('change', this.onChange)
    }
}

const pocketBaseUrl = 'http://127.0.0.1:8090'
const usersCollection = 'TODO_users'
const authStorageKey = 'todo-auth'

const getStoredAuth = () => {
    try {
        return JSON.parse(localStorage.getItem(authStorageKey))
    } catch {
        localStorage.removeItem(authStorageKey)
        return null
    }
}

const refreshAuthentication = async () => {
    const authData = getStoredAuth()

    if (!authData?.token) {
        window.location.replace('./index.html')
        return null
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
            window.location.replace('./index.html')
            return null
        }

        const result = await response.json()

        localStorage.setItem(
            authStorageKey,
            JSON.stringify({ token: result.token, user: result.record })
        )

        return {
            token: result.token,
            user: result.record,
        }
    } catch {
        window.location.replace('./index.html?error=server')
        return null
    }
}

const init = async () => {
    const authData = await refreshAuthentication()

    if (!authData) {
        return
    }

    const usernameElement = document.querySelector(
        '[data-js-current-username]'
    )
    const logoutButtonElement = document.querySelector(
        '[data-js-logout-button]'
    )

    usernameElement.textContent = authData.user.username

    logoutButtonElement.addEventListener('click', () => {
        localStorage.removeItem(authStorageKey)
        window.location.replace('./index.html')
    })

    document.body.classList.remove('is-auth-pending')
    new Todo(authData.user, authData.token)
}

init()
