# Build stage
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Nginx setup
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# We mount our custom nginx.conf via docker-compose, so no need to COPY it here.
# But it's good practice to provide a default or do nothing.
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
