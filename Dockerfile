# Use Nginx image to serve the application
FROM nginx:alpine

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy the local build output to nginx html directory
# Note: You MUST run `yarn build` locally before running `docker build`
COPY dist /usr/share/nginx/html

# Ensure nginx worker can read files copied from the host build output.
RUN chmod -R a+rX /usr/share/nginx/html

# Copy custom nginx configuration for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Generate runtime config from container environment variables before Nginx starts
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["/docker-entrypoint.sh"]
