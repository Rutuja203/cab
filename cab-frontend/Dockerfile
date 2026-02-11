# Production stage
FROM nginx:alpine
COPY dist /usr/share/nginx/html
# Copy custom nginx config to handle React Router
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
