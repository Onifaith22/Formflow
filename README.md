**FormFlow**

FormFlow is a web-based form creation and response management application. It allows users to create forms, share them with respondents, and collect submitted responses.

**Architecture**
FormFlow uses a three-tier architecture:

**Frontend:** React and Vite provide the user interface.
**Backend:** Node.js and Express provide the REST API and handle application requests.
**Database:** PostgreSQL stores application data, including forms and responses.

The frontend communicates with the backend through API requests, while the backend connects to PostgreSQL to store and retrieve data.

**Technology Stack**
React, Vite, Node.js, Express.js, PostgreSQL, Docker, Docker Compose, Nginx

**Running Locally with Docker Compose**

*Prerequisites*
Docker Desktop
Docker Compose

*Start the application*

From the project root directory, run:
docker compose up --build

**The application services are:**

*Technology Stack and Services*

Frontend

Technology: React, Vite, Nginx

Port: 80

Backend

Technology: Node.js, Express

Port: 5001

Database

Technology: PostgreSQL

Port: 5432

The frontend is accessible at:

http://localhost:8080

The backend API is accessible through the frontend’s /api route.

**Docker Hub Images**
The initial versioned images are published on Docker Hub:

Frontend: onifaith22/formflow-frontend:v1.0.0
Backend: onifaith22/formflow-backend:v1.0.0

**AWS Deployment Architecture**
Formflow is deployed on an ubuntu-based Amazon EC2 instance on AWS. Docker compose manages the frontend, backend and postgreSQL containers.

The frontend is served through Nginx and accessed using the EC2 public IP over HTTP on port 80.
the backend and database communicates internally through a Docker network with PostgreSQL kept inaccessible to the public.

The frontend and backend images are pulled from Docker Hub using versioned tags during deployment

**CI/CD Pipeline**
Formflow uses Github action to automate the build and deployment process. When a version tag matching v*.*.* is pushed to the repository, the workflow builds the frontend and backend Docker images and pushes them to Docker Hub.

The workflow then connect to the EC2 instance through SSH, pulls the tagged images and deploys the updated application using Docker Compose. Temporary SSH access is granted to the Github Actions runner during deployment and revoked afterwards.

**Versioning and Rollback**
Formflow uses semantic version tags in the vMAJOR.MINOR.PATCH format to identify application releases. Each releases uses the same version tag for both the backend and the frontend Docker images.

Rollback is performed by specifying a previous image tag and restarting the frontend and backend services with Docker Compose. Thisb allows an earlier application version to be restored without removing the PostgreSQL database or its persistent data.

The rollback process was tested by reverting from v1.0.5 to v1.0.4 and subsequently. restoring v1.0.5.

**Environment Variable and Secrets**

Formflow uses environment variable to manage application configuration and sensitive credentials. Database credentials are stored in an environment file on the EC2 instance, while deployment credentials and access keys are securely managed through Github Actinns secrets
sensitive configuration files and credentials are excluded from version control to prevent accident exposure 

**Project Structure**
The project is organised into separate frontend and backend directories, each containing its application code and Docker configuration. The project root contains the Docker Compose files for local and production environment, the README documentation, and the Github Actions workflow responsible for the automated deployment.

**Project Status**
Formflow has been successfully containerised and deployed to AWS EC2. The CICD Pipelineis operational, and the version-based deployment and rollback have been successfully tested.