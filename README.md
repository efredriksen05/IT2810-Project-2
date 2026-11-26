# T12 - Project 2 - Artex

## Virtual machine

The application is available on the group's virtual machine at:

http://it2810-12.idi.ntnu.no/project2/

The MongoDB database and GraphQL backend are hosted directly on the virtual machine.

The backend is configured to run on port `3001`.

### Apache routing

Apache serves the production frontend from `/var/www/html/project2`.
The following configuration is inside the virtual host in
`/etc/apache2/sites-available/000-default.conf`:

```apache
ProxyPass /project2/graphql http://127.0.0.1:3001/
ProxyPassReverse /project2/graphql http://127.0.0.1:3001/

<Directory "/var/www/html/project2">
    FallbackResource /project2/index.html
</Directory>
```

`FallbackResource` serves the React application when opening or refreshing
client-side routes such as `/project2/login` and `/project2/artworks/57299`.
Existing static files are served directly, and GraphQL requests use the proxy.

After changing the configuration on the VM, validate it before reloading Apache:

```bash
sudo apache2ctl configtest
sudo systemctl reload apache2
```

Only run the reload after the configuration test reports `Syntax OK`.

## Test user

Reviewers can use the app without creating an account:

| Username   | Password    |
| ---------- | ----------- |
| `VanGoggi` | `Artex2026` |

Use **Use test account** on the login page, or in the dialog shown when a signed-out user tries to save an artwork. The account has a profile picture, a cover image and two galleries, _Inspiration_ and _My masterpieces_.

On startup, the backend adds the account, its images and galleries if they are missing, and fills a gallery again if it has been emptied. The account is shared by all reviewers and cannot be deleted.

## Overview

Artex is a searchable artwork catalogue developed as part of IT2810 Web Development at NTNU.

The application allows users to explore artworks from the Metropolitan Museum of Art collection through a React frontend connected to our own GraphQL backend and MongoDB database.

Users can search, filter and sort the artwork catalogue, browse results using pagination and open individual artworks to view additional information. Users can also create an account, log in, create personal galleries and add artworks to their galleries. User-generated gallery data is stored persistently in the database.

For the third delivery, the project represents a first complete prototype of the application, with particular focus on catalogue functionality, frontend/backend integration, accessibility and sustainable web development.

## Getting started

Use the Node.js version in `.nvmrc` (22.23.3). From the repository root:

```bash
nvm install
nvm use
npm ci
```

Run `nvm use` in each new terminal before starting the frontend or backend. Node 20 is not supported by the current test dependencies.

The repository contains separate `frontend` and `backend` directories.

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

### Database connection

The MongoDB database is hosted on the group's virtual machine.

When running the backend locally, an SSH tunnel can be used to connect to the database.

Open a separate terminal and run:

```bash
ssh -N -L 27018:127.0.0.1:27017 <username>@it2810-12.idi.ntnu.no
```

Replace `<username>` with your NTNU username and keep the terminal open while running the backend.

### Backend

Navigate to the backend directory and install the dependencies:

```bash
cd backend
npm install
```

The backend requires a `JWT_SECRET` for authentication.

Create a `.env` file in the backend directory and add:

```env
JWT_SECRET=<your-secret>
```

A random secret can for example be generated with:

```bash
openssl rand -hex 32
```

Start the backend while connected to the database through the SSH tunnel:

```bash
MONGODB_URI=mongodb://127.0.0.1:27018 npm run dev
```

The GraphQL backend is available locally at:

```text
http://localhost:3001/
```

To run the complete application locally, the SSH tunnel, backend and frontend must run at the same time.

## Code quality and testing

The project uses ESLint and Prettier. After installing the root, frontend and backend dependencies, run these commands from the repository root:

```bash
npm run check         # Formatting, lint and production builds for both projects
npm run format        # Fix formatting
npm run format:check  # Check formatting without changing files
```

You can also run `npm run lint` and `npm run build` separately from the root, frontend or backend directory.

Check dependency security in all three packages:

```bash
npm audit
npm --prefix frontend audit
npm --prefix backend audit
```

The frontend and backend override `minimatch` to a patched 11.x release because their lint dependencies still request vulnerable 10.x versions. See the [security advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249). Review this override when updating ESLint or typescript-eslint; remove it once their dependency versions include the fix.

The `packages are looking for funding` message is informational and does not indicate an error or vulnerability.

The application is structured into pages, reusable components, hooks, stores and types to separate responsibilities and make the code easier to maintain and test.

Testing will be expanded further towards the final delivery. The final project will include component testing using Vitest, API testing and automated end-to-end testing of important user flows.

For the third delivery, the primary focus has been completing and validating the functional prototype, including search, pagination, filtering, sorting, authentication, galleries, accessibility and sustainable development choices.

## Main functionality

The application currently supports:

- Searching artworks by title or artist
- Case- and accent-insensitive search that matches the start of words, so _gog_ finds _Gogh_ and _cezanne_ finds _Cézanne_
- Search submission through a search button to avoid unnecessary requests
- Artist filtering with debounced artist search
- Country filtering, where each artwork's country and culture are grouped into one option per country, and values that are not a known country or region are grouped under Other
- Sorting by title, artist and year
- Filtering by time period or a year range, where the year slider spans the oldest to the newest artwork that matches the other filters
- Quick filters that combine several filters and a sort order in one click, such as _Egypt's New Kingdom_ (country, art period, time period and oldest first) or _Hokusai and his school_
- Server-side filtering and sorting
- Pagination of artwork results
- Individual artwork detail pages
- Responsive layouts for different screen sizes
- User registration and login
- Protected profile pages for authenticated users
- Creation of personal galleries
- Adding artworks to galleries
- Persistent user-generated gallery data
- Profile and cover image customization
- Loading, empty and error states for relevant functionality

Sorting, filtering and pagination are performed through the backend rather than only on the data currently loaded in the browser. This allows the solution to scale to larger datasets.

## Technologies

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Zustand
- React Select
- Lucide React

### Backend

- Node.js
- TypeScript
- GraphQL
- Apollo Server
- MongoDB

### Development tools

- ESLint
- Prettier
- Git
- GitLab

## Technical choices

The project is divided into a frontend, backend and database. The frontend is built with React and TypeScript using Vite, while the backend is built with Node.js, TypeScript, GraphQL and Apollo Server. MongoDB is used to store artwork data, users and galleries.

The frontend communicates with the backend through GraphQL. This allows the client to request only the fields it needs and makes it possible to perform pagination, search, filtering and sorting on the backend instead of loading the complete dataset into the browser.

Artwork results are loaded using pagination. The frontend sends a `limit` and `offset` to the GraphQL backend, and the backend retrieves only the requested portion of the dataset from MongoDB. The catalogue currently displays 12 artworks per page. This approach was chosen with scalability in mind, since the application should be able to handle a significantly larger dataset without transferring all artwork data to the client at once.

Filtering and sorting are also performed by the backend so that they apply to the complete result set rather than only the artworks currently displayed in the browser. The application supports sorting by title, artist and year in ascending or descending order. The year range is returned together with the other filter options and leaves out the selected time filter, so a chosen range can always be widened again.

The main artwork search is submitted explicitly instead of sending a request for every character typed into the search field. Artist search uses a debounce before requesting matching artists from the backend. These choices reduce unnecessary network requests while still providing a responsive user experience.

Zustand is used for shared frontend state. Authentication state, including the current user and authentication token, is stored in a central Zustand store and shared across login, registration, protected routes, profile navigation and authenticated gallery functionality. The store is persisted using `sessionStorage`, allowing the user to remain logged in when refreshing the page during the same browser session.

State that only belongs to a single component remains managed using React state. Form input, modal visibility, loading states and locally fetched gallery data are therefore kept local instead of being moved into global state unnecessarily.

Artex also includes persistent user-generated data through personal galleries. Authenticated users can create galleries and add artworks to them. Gallery information and artwork IDs are stored in MongoDB, so the data remains available after refreshing or logging in again. When an artwork is added to a gallery, set-based database updates are used to avoid storing the same artwork multiple times in the same gallery.

The design is based on our Figma prototype and is implemented responsively so that the layout adapts to different screen sizes. The frontend is divided into reusable components and hooks to separate responsibilities and make the code easier to maintain and test.

## Search, filtering and sorting at scale

Each artwork stores a small set of derived fields (`normalized`): lowercase search words without accents, normalized filter values, its origins, start and end year, and sort keys. They are built by one function (`backend/src/features/artworks/normalizedFields.ts`), set by the import script and added on backend startup to artworks that are missing them. The fields are indexed, so search, every filter and every sort order use an index instead of computing values for every artwork in each query.

Search matches the start of words, ignoring letter case and accents, so the search can use an index. A search for the middle of a word, such as _ogh_ for _Gogh_, no longer matches.

Sorting and filter comparisons use the same case- and accent-insensitive collation as the indexes (`backend/src/features/artworks/collation.ts`); MongoDB only uses an index when the query and the index share a collation.

### Measured results

`npm run benchmark:queries -- --setup --drop` in `backend` copies the collection 30 times into a separate `artex_benchmark` database (107,730 artworks), runs each request without and with the indexes, and deletes the copy afterwards. Times are the median of five runs.

| Request                           | Artworks read: no index | Artworks read: index | Results: no index | Results: index | Filter options: no index | Filter options: index |
| --------------------------------- | ----------------------: | -------------------: | ----------------: | -------------: | -----------------------: | --------------------: |
| Search one word                   |                 107,730 |                  450 |            467 ms |          12 ms |                  2047 ms |                 40 ms |
| Search two words                  |                 107,730 |                  540 |            525 ms |          12 ms |                  2077 ms |                 46 ms |
| Origin and time period            |                 107,730 |                4,620 |            200 ms |          33 ms |                  1060 ms |                369 ms |
| Artists and year range            |                 107,730 |                1,410 |            525 ms |          18 ms |                  1201 ms |                188 ms |
| Title A–Z, first page             |                 107,730 |                   12 |            209 ms |           7 ms |                  2261 ms |               2071 ms |
| Artist Z–A, page at offset 50,000 |                 107,730 |                   12 |            521 ms |          42 ms |                  2192 ms |               2088 ms |
| Art period, newest first          |                 107,730 |                3,420 |            166 ms |          28 ms |                  1110 ms |                514 ms |

On the real collection (3,591 artworks), the same queries went from reading every artwork to reading only the matches, for example 1 artwork for a one-word search and 12 for a sorted page.

The filter options without any active filter still count every artwork, because each option's count needs all of them. With filters active they read only the matching artworks. Caching the unfiltered counts would be the next step for a much larger collection.

## Accessibility

Accessibility has been considered throughout the frontend implementation.

Examples of accessibility choices include semantic HTML elements such as `main`, `section`, `form`, `button` and links, labels connected to form inputs, `aria-label` for icon-only controls and accessible attributes for expandable filters and dialogs.

The catalogue search uses `role="search"`, while relevant feedback is presented using `role="alert"` and `role="status"`. Meaningful images use alternative text, while decorative images use empty alternative text where appropriate. Interactive elements use keyboard-accessible buttons and links, and visible focus styles are included for relevant controls.

The application also provides loading states, empty-result messages and error feedback so that users receive clear information about what is happening.

The main flows can be used with the keyboard alone. The catalogue starts with a skip link past the hero, each page has its own title, and focus moves to the page heading after navigation. When the user returns from an artwork, focus goes back to the card that was opened.

Headings follow a logical order on every page. The artwork page is an `article`, with the image in a `figure` and the details in a description list, so screen readers and browser reader mode can follow its structure. Icon-only controls have labels, and controls with visible text are named by that text. Text colours meet the WCAG AA contrast ratio of 4.5:1 in both the light and the dark theme.

Automated E2E tests run [axe](https://github.com/dequelabs/axe-core) against the WCAG 2.1 A and AA rules on the main pages and dialogs, in both themes and on desktop and mobile. Another E2E test covers the skip link and focus handling. The tests are in `e2e/accessibility.spec.ts`, `e2e/accessibility.mobile.spec.ts` and `e2e/keyboard.spec.ts`.

## Sustainable web development

Sustainable web development has influenced several technical and design choices in Artex.

Pagination ensures that only a limited number of artworks are retrieved at a time instead of transferring the complete database to the browser. Server-side filtering and sorting further reduce unnecessary client-side processing and data transfer.

The main artwork search is triggered by form submission rather than every keyboard input, while artist search uses debouncing. This reduces unnecessary network requests.

GraphQL allows each view to request only the fields it needs. The catalogue view therefore retrieves only the information required for artwork cards, while additional artwork information is fetched when the user opens an individual detail page.

Artwork listings use smaller artwork image variants where available rather than unnecessarily requesting higher-resolution images. Missing images are handled using placeholders.

The hero images are WebP files scaled to the size they are shown at. The page only loads the images for the current theme and screen size, and the other theme's images are loaded only after switching theme. A visit to the catalogue therefore loads 121–656 KB of hero images, down from 15.3 MB.

Together, these choices reduce network traffic, browser memory usage and unnecessary client-side computation while also improving the scalability of the application.

## Use of AI

AI has been used as a supporting tool during the development of Artex.

It has mainly been used for discussing implementation approaches, troubleshooting development and configuration issues, explaining unfamiliar technologies and concepts, reviewing code and suggesting improvements, discussing accessibility and sustainable web development, supporting documentation and wording, and identifying possible edge cases.

AI-generated suggestions are reviewed and adapted before being included in the project. The group aims to understand and be able to explain all code that is committed.

Issues, branches, pull requests and code reviews are used to maintain control over the development process and ensure that changes are reviewed and understood by the group.

AI is therefore used primarily as a development and learning aid rather than as a replacement for the group's own implementation and technical decisions.

## Developed by

- Emma Fredriksen
- Mina Ellingsen
- Karen Skauge
- Gurveer Singh
