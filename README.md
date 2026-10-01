# T12 -Project-2 - Artex

Repository for team IT2810-H26-T12 in IT2810-H26.

## Project idea

Artex is a webpage that allows users to explore artworks from all around the world by searching, sorting and filtering through them. Users can create their own accounts to save artworks in their own lists.

The Idea was brought to light by one of the students in the group as soon as the project description was announced. We were a bit unsure that the art gallery would be accepted as there were no direct GraphQL APIs out there, but after asking the academic staff, we got reassurance, and started on the Figma.

## API

There were different APIs giving approximately the same functionality, some had more art, some were more modern on the layout. We ended up asking a LLM for the differences on the APIs in question and got a clear answer that the Art Institute of Chicago seemed like the best way to go. After some more research we ended up going with this API. Link to API documentation:

```
https://api.artic.edu/docs/#introduction
```

## Functionality

The user will start on the landing page, and everything will be visible to a user without an account. The user can select a specific art piece and view more information in it, the backstory, the year it was made, the origin country and some other information.

Users that are not logged in will not be able to add artworks to their gallery and the add ("+") button will not be visible. When the user makes an account, on the “create account” page and logs in on the “log in” page, they can add the art to their gallery with the “+” button, which is now visible.

The gallery made by the user can be found in the “profile” page, with some other options for managing their account. This page has not been implemented in Figma but is planned for in the actual project.

## Technology choices and reasoning

The application will be developed using React, TypeScript and Vite, following the requirements of the project. For styling, we plan to use Tailwind CSS, as it makes it easier to create a consistent and responsive design while keeping the styling close to the components. We also plan to use Lucide for icons, since it provides a simple and consistent set of icons that fits well with the visual style of the application. The backend will be developed using GraphQL, while the choice of database will be decided later in the project.

## Architecture

The application is planned with a clear separation between the frontend, backend and database. Data from the Art Institute of Chicago API will be imported into our own database. The React frontend will communicate with our own GraphQL backend, which will handle requests such as searching, filtering, retrieving artwork details and managing user-generated data. The backend will then communicate with the database rather than having the frontend access the external API directly. Both the backend and database will later be hosted on the group’s virtual machine.

## Sustainability

We aim to consider sustainability by making choices that reduce unnecessary data usage and system load. This includes using caching where appropriate, limiting unnecessary API requests, and only fetching the data that is actually needed. Images and search results will also be loaded gradually so that the application does not load more content than necessary.

## Prototype

To visualize our ideas, we developed a Figma prototype, with snapshots shown below. The prototype demonstrates several of the features described earlier, along with some additional functionality, such as user accounts, artwork pages, search and filtering. The design follows a clean and minimal visual style that keeps the artworks at the center of the experience. We also considered accessibility when selecting colors and designing the interface, aiming for sufficient contrast, clear navigation, and an intuitive experience for a wide range of users.

<p>
  <img src="/docs/images/create_account.png" width="400">
  <img src="/docs/images/log_in.png" width="400">
</p>
<img src="/docs/images/artwork.png" >
<img src="/docs/images/artex_main.png" >
