ARG DOCKER_IMAGE_VSN

FROM $DOCKER_IMAGE_VSN AS release

ARG DOCKER_IMAGE_WORK_DIR

WORKDIR $DOCKER_IMAGE_WORK_DIR

RUN apk add --update --no-cache python3 && ln -sf python3 /usr/bin/python

RUN apk add --no-cache build-base bash git

COPY ./package.json ./package-lock.json ./Dockerfile ./Makefile .git ./

RUN npm set progress=false && npm config set depth 0

RUN npm install --only=production --loglevel=silent

COPY ./src ./src
COPY ./deps ./deps

CMD ["npm", "run", "start"]

# ---------------------------------------------------------
