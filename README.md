**FormFlow**

FormFlow is a web-based form creation and response management application. It allows users to create forms, share them with respondents, and collect submitted responses.

**Architecture**
FormFlow uses a three-tier architecture:

**Frontend:** React and Vite provide the user interface.
**Backend:** Node.js and Express provide the REST API and handle application requests.
**Database:** PostgreSQL stores application data, including forms and responses.

The frontend communicates with the backend through API requests, while the backend connects to PostgreSQL to store and retrieve data.

**Technology Stack**
React
Vite
Node.js
Express.js
PostgreSQL
Docker
Docker Compose
Nginx

**Running Locally with Docker Compose**

*Prerequisites*
Docker Desktop
Docker Compose

*Start the application*

From the project root directory, run:
docker compose up --build

**The application services are:**

**Service**         **Technology**                  **Port**
Frontend            React, Vite and Nginx               80
Backend             Node.js and Express                 5001
Database            PostgreSQL                          5432

The frontend is accessible at:

http://localhost:8080

The backend API is accessible through the frontend’s /api route.

**Docker Hub Images**
The initial versioned images are published on Docker Hub:

Frontend: onifaith22/formflow-frontend:v1.0.0
Backend: onifaith22/formflow-backend:v1.0.0

**Project Status**
This project is being developed as part of a Cloud and DevOps capstone, with a focus on containerization, deployment automation, continuous integration and continuous delivery (CI/CD), and rollback procedures.