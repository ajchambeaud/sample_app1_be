FROM node:20-alpine

# sqlite3 is a native module; Alpine needs build tools to compile it when a
# prebuilt binary is unavailable for the current (node-version, libc) pair.
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src

EXPOSE 3901

CMD ["npm", "run", "dev"]
