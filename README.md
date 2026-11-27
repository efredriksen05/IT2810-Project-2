# T12 - Project 2 - Artex

## Virtual machine

The application is available on the group's virtual machine at:

http://it2810-12.idi.ntnu.no/project2/

The MongoDB database and GraphQL backend are hosted directly on the virtual machine. The backend is configured to run on port `3001`.

## Overview

Artex is a searchable artwork catalogue developed as part of IT2810 Web Development at NTNU. The application allows users to explore artworks from the Metropolitan Museum of Art collection through a React frontend connected to our own GraphQL backend and MongoDB database.

Users can search, filter and sort the artwork catalogue, browse results using pagination and open individual artworks to view additional information. Users can also create an account, log in, create personal galleries and add artworks to their galleries. User-generated gallery data is stored persistently in the database.

## Developed by

- Emma Fredriksen
- Mina Ellingsen
- Karen Skauge
- Gurveer Singh

## Getting started

Use the Node.js version in `.nvmrc` (22.23.3). From the repository root:

```bash
nvm install
nvm use
npm ci
```

Run `nvm use` in each new terminal before starting the frontend or backend. Node 20 is not supported by the current test dependencies.

### Database connection

The MongoDB database is hosted on the group's virtual machine. When running the backend locally, an SSH tunnel can be used to connect to the database. Open a separate terminal and run:

```bash
ssh -N -L 27018:127.0.0.1:27017 <username>@it2810-12.idi.ntnu.no
```

Replace `<username>` with your NTNU username and keep the terminal open while running the backend.

### Backend

Before starting the backend, a `.env` file must be created in the `backend` directory and configured with a JWT secret. For detailed instructions on how to create and configure the file, see the [Environment Setup Guide](/docs/env_setup.md).

#### Installation and Startup

Navigate to the backend directory and install the dependencies:

```bash
cd backend
npm install
```

Start the backend while connected to the database through the SSH tunnel:

```bash
MONGODB_URI=mongodb://127.0.0.1:27018 npm run dev
```

The GraphQL backend is available locally at:

```text
http://localhost:3001/
```

### Frontend

Navigate to the frontend directory and install the dependencies:

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

The application will normally be available at:

```text
http://localhost:5173/
```

### Test User

The application can be explored using a predefined test account. This account contains pre-existing galleries and sample data, providing a realistic representation of how the application is intended to be used. The login credentials for the test account are provided below but can also be accessed to a temporary button on the login page:

Username

```
VanGoggi
```

Password

```
Artex2026
```

_Note:_ This account can't be deleted in the graphical user interface to ensure it is available to all testers. To test account deletion please create your own account.

## Functionality

The application currently supports:

| Functionality                   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| :------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue exploration           | Users can explore the artwork catalogue, which displays 12 artworks per page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Search for artworks and artists | Users can perform case-insensitive searches for artworks and artists within the catalogue. Searches are submitted explicitly by pressing the search button to avoid unnecessary requests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Filter artworks                 | Artworks can be filtered by artist, origin, art period, time period and year range. Origin combines the country and culture of an artwork, and each filter allows several values at once. Quick filters combine several filters into one click, such as "Impressionists, 1870–1890", and clicking one again removes it. Each filter option shows how many artworks it would match, and filter sections that are in use are marked. The number of selected filters is displayed in the filter panel. Users can search for specific filter options, with debouncing applied to reduce unnecessary requests and ensure a responsive experience. When five or fewer options are available, the search field is hidden and all options are displayed. Only filter options that yield results are shown. The available date range is dynamically adjusted based on the oldest and newest matching artworks. Filter selections and the state of the filter panel are preserved, allowing users to navigate between pages and explore individual artworks without losing their preferences. |
| Sort artworks                   | Artworks are sorted by their IDs by default. Users can change the sorting order based on title or artist (alphabetical or reverse alphabetical), or year (oldest or newest first).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Pagination                      | The catalogue loads and displays 12 artworks per page. Users can navigate between pages using the provided pagination controls. This limits the amount of data fetched at a time by loading artworks only when needed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Artwork details                 | Users can select an artwork from the catalogue to explore additional information, such as its medium, culture, period, place, dimensions, artist, and year. The available information may vary between artworks depending on the data provided by the Met API.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Account creation and management | Users can register an account with a unique username and a password containing at least eight characters. Registered users can log in and access their personal data, which is associated with their account. Passwords are securely stored, and users can delete their accounts through the settings on their profile page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Gallery creation and management | Users can create personal galleries to save and organize artworks. Galleries can be renamed, and saved artworks can be removed. Artworks can be added to galleries directly from the catalogue or the artwork details page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Profile customization           | Users can personalize their profiles by uploading a profile image and a cover image. Both images must be in JPEG, PNG, or WebP format and have a maximum file size of 2 MB each. The images are displayed alongside the username on the profile page, where users can access their galleries and manage their account settings.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Responsive design               | The application features a responsive layout that adapts to different screen sizes, providing a consistent user experience across desktop, tablet, and mobile devices.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Accessibility                   | The application supports keyboard navigation and makes consistent use of ARIA labels and alternative text for images. Colors have been selected with contrast and readability in mind to improve accessibility.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Error handling                  | Users receive error feedback when data cannot be loaded, a form submission fails or an action cannot be completed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Technologies

The application is built using a combination of technologies that support its functionality, performance, maintainability, and development workflow. The technologies are categorized below according to their role in the project.

### Frontend

| Technology     | Purpose                                                              |
| :------------- | :------------------------------------------------------------------- |
| React          | Builds the user interface using reusable components                  |
| TypeScript     | Static typing and type checking                                      |
| Vite           | Runs the frontend development server and builds the application      |
| Tailwind CSS   | Component styling and creation of responsive and consistent layouts  |
| React Router   | Handles client-side routing and navigation without full page reloads |
| Zustand        | Manages shared client-side application state across components       |
| Apollo Client  | Fetches, modifies, and caches data from the GraphQL backend          |
| Lucide React   | Icon library                                                         |
| React Compiler | Automatic optimization of React components through memoization       |

### Backend

| Technology    | Purpose                                                        |
| :------------ | :------------------------------------------------------------- |
| Node.js       | Runtime environment for the backend                            |
| TypeScript    | Static typing and type checking                                |
| GraphQL       | Defines the API schema, queries, and mutations                 |
| Apollo Server | Hosts the GraphQL API and handles incoming requests            |
| MongoDB       | Stores artworks, user accounts, galleries, and associated data |
| dotenv        | Loads environment variables from the `.env` file               |

### Authentication and Security

| Technology            | Purpose                                                      |
| :-------------------- | :----------------------------------------------------------- |
| JWT                   | Token-based user authentication                              |
| jsonwebtoken          | Generates, signs, and verifies JWTs                          |
| Node.js crypto/scrypt | Hashes passwords with a random salt and verifies them safely |

### Testing

| Technology                 | Purpose                                           |
| :------------------------- | :------------------------------------------------ |
| Vitest                     | Automated frontend and backend testing            |
| React Testing Library      | Testing React components and their behaviour      |
| Testing Library User Event | Simulation of user interactions during testing    |
| Testing Library Jest DOM   | Additional assertions for DOM elements            |
| jsdom                      | Simulated browser environment for frontend tests  |
| Playwright                 | End-to-end testing of user flows in real browsers |

### Development Tools

| Technology | Purpose                                                     |
| :--------- | :---------------------------------------------------------- |
| ESLint     | Static code analysis and enforcement of coding standards    |
| Prettier   | Consistent code formatting                                  |
| tsx        | Execution of TypeScript files and automatic backend reloads |
| npm        | Dependency management and execution of project scripts      |
| Git        | Version control and tracking of code changes                |
| GitHub     | Repository hosting, issue tracking, and collaboration       |

### External APIs

| Technology                                    | Purpose                                    |
| :-------------------------------------------- | :----------------------------------------- |
| The Metropolitan Museum of Art Collection API | Source of artworks and associated metadata |

## Technical choices

Throughout the development of our project, we have made several decisions regarding both technical implementation and design. Many of these decisions arose naturally and were addressed as the project evolved. However, several fundamental decisions were made simultaneously during the early stages of development, such as the choice of database, frameworks, and overall application architecture.

Based on previous experience and common development practices, we divided the application into three main parts: a frontend, a backend, and a database. The frontend is built with React and TypeScript, using Vite as the development and build tool. React's component-based architecture allows us to divide the user interface into smaller, reusable components with clearly defined responsibilities. TypeScript complements this approach by providing static typing and reusable type definitions, making the codebase more consistent, reliable, and easier to maintain.

The backend technologies were primarily chosen based on the project requirements and information presented in the lectures. Node.js, TypeScript, and GraphQL were explicit requirements, so the remaining technologies were selected with these in mind. Some of our team members had previous experience with MongoDB and were familiar with its scalability and ability to handle large amounts of data. Although our application currently operates with a relatively small dataset, scalability is an important aspect of the project assignment. We therefore chose MongoDB to accommodate potential future growth and ensure that the database architecture would not be limited by the current size of our dataset. Apollo Server was introduced in the lectures as a technology commonly used alongside MongoDB in GraphQL-based applications. As we had little to no previous experience with GraphQL-based backend development, we used the lectures as a starting point. After evaluating whether Apollo Server supported the requirements and intended functionality of our application, we decided to incorporate it into our backend architecture.

### Scalability

The catalogue currently holds about 3,600 artworks, but the backend is built so that the work per request stays small as the collection grows. Search, filtering and sorting run in the database before pagination, and only one page of 12 artworks is returned. Profile galleries are also loaded one page at a time, with the cover images for a page fetched in one request.

To let MongoDB use indexes for these operations, every artwork stores derived fields: the words of its title and artist in lower case and without accents, its grouped origins, its art period and a sortable title. The fields are added on import and on server startup. The search matches the start of words, so "gog" finds "Gogh". Matching anywhere in a word would require reading every artwork, so we chose word starts to keep the search indexed.

We measured the effect on a copy with 107,730 artworks. With indexes, the database examined more than 95% fewer documents, and artwork queries were 84–98% faster. The method and all results are described in [Benchmarks](docs/benchmarks.md).

### Communication

The frontend uses predefined GraphQL operations to request the fields each view needs. The catalogue sends a `limit` and `offset` to load 12 artworks per page. The backend applies search, filtering and sorting before pagination so these operations cover the whole catalogue. It returns the requested page and the total result count, which the frontend uses to render pagination controls. This bounds the number of artworks transferred per request as the catalogue grows. See the [GraphQL operation reference](docs/operation_reference.md) for the available queries and mutations.

### Application design and data

Zustand shares the current user and authentication token across login, registration, protected routes, profile navigation and authenticated gallery actions. Persisting the store in `sessionStorage` keeps users signed in when they refresh the page during the same browser session. React manages local UI state such as form input and modal visibility, while Apollo manages GraphQL results and their loading state.

Personal galleries are user-generated data stored in MongoDB. Each gallery stores its owner, title and saved artwork IDs, so users can access their galleries again after refreshing or signing back in. Gallery queries and mutations check ownership on the server. Adding an artwork uses MongoDB's `$addToSet` update to store each artwork ID only once per gallery.

The design follows the team's Figma prototype and adapts to different screen sizes. Reusable React components and hooks keep UI rendering separate from shared behaviour such as data fetching, which makes both easier to maintain and test.

## Code quality tools and testing

### Code quality

The project uses ESLint and Prettier to improve code quality. After installing the root, frontend and backend dependencies, run these commands from the repository root:

```bash
npm run check         # Formatting, lint and production builds for both projects
npm run format        # Fix formatting
npm run format:check  # Check formatting without changing files
```

You can also run `npm run lint` and `npm run build` separately from the root, frontend or backend directory.

### Dependency security

To identify known security vulnerabilities in third-party dependencies, `npm audit` can be run for all three packages using the following commands, without the assosiated comments, from the root directory:

```bash
npm audit
npm --prefix frontend audit
npm --prefix backend audit
```

The frontend and backend override `minimatch` to a patched 11.x release because their lint dependencies still request vulnerable 10.x versions. See the [security advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249).

### General tests

Application logic is tested using Vitest to verify that individual parts of the application work as intended. To run the tests, navigate to the `frontend` or `backend` directory, depending on which part of the application you wish to test, and run the following command:

```bash
npm test
```

_Note:_ The API tests in the backend (`artworks-search`, `artworks-filtering`, `artworks-sorting` and `artwork-filter-options`) send requests to a running backend at `http://127.0.0.1:3001/`. Before running `npm test` in the `backend` directory, open the SSH tunnel and start the backend as described in [Backend](#backend), otherwise these tests fail.

### E2E Testing

Several end-to-end (E2E) tests have been implemented to verify that main user flows and edge cases work as intended. All E2E tests can be run using the following command from the root directory:

```
npm run test:e2e
```

_Note:_ Keep the MongoDB tunnel on port `27018` active, provide `JWT_SECRET` in `backend/.env`, and stop any existing backend on port `3001`

To ensure that the E2E tests do not interfere with the application's existing data and vice versa, we have created a separate database, `artex_e2e_test`, dedicated to testing. This allows the tests to run in an isolated environment without affecting the application's regular data. Playwright seeds `artex_e2e_test`, starts a backend using that database, and starts or reuses the frontend on port `5173`.

### What the tests cover

| Test suite                                  | What is tested                                                                                                                                                                                                                                                                                                                                                                                             |
| :------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend (Vitest and React Testing Library) | Pages, components and hooks with mocked GraphQL responses: search and filters in the address, pagination, login and returning to the previous page, galleries, profile images, account deletion, keyboard navigation, page structure and updates to the Apollo cache.                                                                                                                                      |
| Backend unit tests (Vitest)                 | Date normalization, grouping of origins, the derived search and filter fields, validation and the test user.                                                                                                                                                                                                                                                                                               |
| Backend API tests (Vitest)                  | Search, filtering, sorting and filter options through the GraphQL API, as well as authentication, galleries, profile images, account deletion and invalid input such as unusual searches, page numbers, year ranges, IDs and gallery titles.                                                                                                                                                               |
| E2E (Playwright)                            | The main user flows from search to saving an artwork in a gallery, the test account and quick filters, keyboard use of the catalogue, dialogs and menus, and unusual use such as invalid addresses, special characters and very long searches. Every page and dialog is checked with axe against WCAG 2.2 A and AA in both light and dark mode. Separate tests run on a mobile screen with reduced motion. |

## Accessibility

Artex aims to provide an accessible and inclusive user experience. Keyboard navigation is supported, with a distinct focus outline applied to interactive elements to clearly indicate when they are in focus. Input fields are associated with their corresponding labels, while aria-label is used for icon-only controls. Appropriate ARIA attributes are also used for expandable filters and dialogs to improve accessibility for users who rely on screen readers. We also tried to support assitive technologies by using semantic HTML elements such as`<main>`, `<section>`, `<form>` and `<button>` and having meaningful alternative text, such as artwork title, for important images (decorative images use empty alternative text where appropriate).

A skip link at the top of the catalogue lets keyboard users jump past the hero straight to the results. Every page has its own title, such as "Irises | Artex", and focus moves to the main heading when a new page opens, so screen reader users hear where they are. Dialogs keep focus inside while they are open and return it to the button that opened them when they close. Form errors are linked to their fields, so they are read together with the field, and animations are turned off for users who prefer reduced motion.

The application's color palette has been chosen with readability and color contrast in mind across both light and dark mode. The color contrasts has been evaluated through automated accessibility testing using axe, with the aim of meeting the WCAG AA minimum contrast ratio of 4.5:1 for normal-sized text. The application also provides loading states, empty-result messages and error feedback so that users receive clear information about what is happening.

## Sustainability

Sustainability has been a consideration throughout the development process and is reflected in several of Artex's current implementation choices. Our measures and approach are documented in the table below:

| Implementation                    | Description                                                                                                                                                                                                                                  | Sustainability impact                                                                                                                                     |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pagination                        | Only 12 artworks are retrieved at a time rather than transferring the entire dataset to the browser.                                                                                                                                         | Reduces data transfer and browser memory usage.                                                                                                           |
| Server-side filtering and sorting | Filtering and sorting are performed on the backend rather than in the browser.                                                                                                                                                               | Reduces unnecessary data transfer and client-side computation.                                                                                            |
| Caching                           | Previously fetched data is cached using Apollo Client, allowing existing data to be reused.                                                                                                                                                  | Reduces repeated network requests and backend workload.                                                                                                   |
| Search on submission              | The main artwork search is triggered by form submission rather than every keystroke.                                                                                                                                                         | Avoids unnecessary network requests and backend processing.                                                                                               |
| Debouncing                        | The search functionality within the artist filter uses debouncing.                                                                                                                                                                           | Reduces the frequency of network requests during user input.                                                                                              |
| Selective data fetching           | GraphQL queries are defined according to the specific data requirements of each view. The catalogue retrieves only the information required for artwork cards, while additional information is fetched when opening an artwork details page. | Reduces unnecessary data transfer and memory usage.                                                                                                       |
| Image optimization                | Artwork listings use smaller image variants where available rather than requesting higher-resolution images.                                                                                                                                 | Reduces image-related data transfer and browser resource usage.                                                                                           |
| Image placeholders                | Missing artwork images are handled using placeholders.                                                                                                                                                                                       | Avoids unnecessary attempts to display unavailable images.                                                                                                |
| Image upload size limit           | User-uploaded profile and cover images are limited to a maximum file size of 2 MB per image.                                                                                                                                                 | Limits storage requirements and reduces the amount of data transferred when uploading and retrieving user images.                                         |
| Database indexes                  | Search, filtering and sorting use indexes on derived fields that are stored with each artwork.                                                                                                                                               | In our benchmark the database examined more than 95% fewer documents per request, which reduces the server's work and energy use as the collection grows. |
| Hero images                       | The hero images are compressed WebP files, and only the images for the active theme and screen size are loaded: one image on mobile and two on desktop.                                                                                      | With an empty cache, the hero went from 14.6 MiB to between 119 and 641 KiB.                                                                              |
| Code splitting                    | The login, create account, profile, artwork and gallery pages are loaded only when they are visited. Large libraries are placed in separate files that the browser can keep cached when only our own code changes.                           | Less code is downloaded on the first visit and after updates.                                                                                             |
| Font loading                      | The font is loaded without blocking the first paint, and the connection to the font server is opened early. Text shows in a fallback font until the font arrives.                                                                            | The page can be read sooner, without waiting for the font.                                                                                                |
| Light and dark mode               | Users can choose between light and dark mode according to their preferences. Darker colors require less power on OLED displays.                                                                                                              | Enables users to potentially reduce their device's energy consumption, depending on display technology, brightness settings, and displayed content.       |

After the changes to images, code splitting and font loading, the Lighthouse performance score on mobile went from 79 to 95. The latest Lighthouse scores are:

| Lighthouse | Performance | Accessibility | Best practices | SEO |
| :--------- | ----------: | ------------: | -------------: | --: |
| Mobile     |          95 |           100 |             56 | 100 |
| Desktop    |         100 |           100 |             56 | 100 |

Together, these technical and visual design choices contribute to more efficient resource usage by reducing network traffic, browser memory usage, unnecessary computation on both the client and server, and potentially the energy consumption of users' devices.

## Use of AI

Initially, we wanted to develop as much of the project as possible with little to no reliance on AI-generated code. Rather than having AI write code for us, we intended to use it as a learning tool to explain fundamental concepts and assist with debugging. We believed that relying on AI without a basic understanding of the underlying technologies would not benefit our learning objectives or the project itself, as AI can amplify both good and bad development practices.

However, this approach proved to be time-consuming and difficult to maintain in practice, and our use of AI gradually increased. As we progressively allowed AI to take on a larger role in the development process, we did not fully recognize this shift and consequently failed to adapt our development practices accordingly. Since our initial intention was to write most of the code ourselves, we did not establish a shared context for AI agents, discuss effective prompting strategies, or define common practices for reviewing AI-generated code and ensuring code quality. This resulted in a less structured and increasingly inconsistent codebase, where none of us had a complete understanding of the implementation.

In practice, we used the AI assistants Claude Code and Codex for four kinds of work: explaining concepts and error messages, planning the steps of an issue, writing and refactoring code, and writing tests. Towards the end, we also used them to go through the application systematically, for example to check responsiveness at different screen sizes and to find unused code. AI did not decide what to build. Every change started from an issue we wrote, was developed on its own branch and was merged through a pull request that another group member reviewed. Before merging, the change had to pass formatting, lint, type checking and the unit, API and E2E tests, and the reviewer tried it in the browser.

As the submission deadline approached, we therefore carried out a comprehensive refactoring of the entire project. Given that this was a relatively small project with no active users, addressing these issues through refactoring was a feasible approach. However, it resulted in unnecessary technical debt throughout the development process and required additional time and effort that could potentially have been avoided through better practices from the beginning.

Throughout the project, we shared the belief that AI should not replace our own reasoning and that all AI-generated contributions should be critically reviewed. However, we did not translate this shared understanding into concrete guidelines or establish mechanisms to verify that AI-generated code had been thoroughly reviewed and understood. Our review process primarily focused on ensuring that all tests passed and that the application remained functional and responsive before approving merge requests. Beyond these requirements, we had no clearly defined criteria for evaluating general code quality or AI-generated contributions specifically. As a result, the thoroughness and focus of each review largely depended on the individual reviewer. While passing tests and verifying functionality are important aspects of code review, they do not necessarily ensure that the underlying implementation is maintainable, consistent with the existing architecture, or free from unnecessary complexity. This became particularly relevant as our reliance on AI-generated code increased.

As the project progressed, we created numerous issues addressing shortcomings in already implemented functionality rather than focusing solely on further development. We thus gradually established shared practices for documenting and commenting code, separating responsibilities, and extracting logic from components to improve readability, reusability, and maintainability. Although these practices helped improve the overall quality and consistency of the codebase, establishing them earlier would have allowed us to address these concerns proactively rather than through subsequent refactoring. Establishing a similar set of guidelines specifically tailored to AI-generated code would also have been beneficial, particularly to ensure that generated implementations were thoroughly understood, critically evaluated, and aligned with our shared development practices.

The lack of shared guidelines also introduced potential security risks. Throughout the project, we relied on individual team members to recognize and avoid exposing sensitive information to AI tools, such as secrets, credentials, and the contents of `.env` files. Even though we initially did not intend to use AI for code generation, we should have established dedicated configuration files and appropriate access restrictions for AI agents from the beginning.

In retrospect, defining clear boundaries for what AI agents could access and how they could contribute would have been more effective than relying on our own ability to limit AI usage. For future projects, we therefore aim to establish a shared context for AI agents within the repository from the beginning, alongside common guidelines for prompting, reviewing AI-generated code, maintaining code quality, and protecting sensitive information. After this project we consider it important to establish these practices even if extensive use of AI is not initially planned, as its role in the development process may evolve over time, as it did in this project.

## Additional documentation

Further information about the project can be found in the following documents:

- [Environment setup](/docs/env_setup.md)
- [Benchmarks](/docs/benchmarks.md)
- [Scripts](/docs/scripts.md)
- [GraphQL operation reference](/docs/operation_reference.md)
