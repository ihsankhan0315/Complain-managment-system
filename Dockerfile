FROM node:22-bookworm-slim

# Install C++17 toolchain for compiling civicflow_engine
RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ make \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Node dependencies
COPY package*.json ./
RUN npm ci

# Copy full application source
COPY . .

# Compile the C++17 OOP engine binary
RUN g++ -std=c++17 -O2 -Wall -Wextra -Icpp/include cpp/src/main.cpp -o cpp/civicflow_engine

# Build the production React frontend into /app/dist
RUN npm run build

# Ensure persistent storage directories exist (mount volumes here in production)
RUN mkdir -p /app/cpp/data /app/server_data

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Mount /app/cpp/data and /app/server_data to a persistent disk/volume
CMD ["node", "server.ts"]
