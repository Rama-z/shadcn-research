pipeline {
    agent {
        label 'docker'
    }

    options {
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        DOCKER_REGISTRY = 'hub.tritronik.com'
        IMAGE_REPOSITORY = 'hub.tritronik.com/unem/unem-dashboard-web'
        REGISTRY_CREDENTIALS_ID = 'hub-tritronik-credentials'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Prepare') {
            steps {
                sh '''
                    set -eu
                    node --version
                    yarn --version
                    docker version

                    test "$(node -p "process.versions.node.split('.')[0]")" = '24'
                    test "$(yarn --version)" = '1.22.22'
                '''

                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()

                    env.BRANCH_TAG = sh(
                        script: '''
                            printf '%s' "${BRANCH_NAME:-detached}" \
                                | tr '[:upper:]' '[:lower:]' \
                                | sed 's/[^a-z0-9_.-]/-/g; s/^-*//; s/-*$//'
                        ''',
                        returnStdout: true
                    ).trim()

                    if (!env.BRANCH_TAG) {
                        env.BRANCH_TAG = 'detached'
                    }
                }
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'yarn install --frozen-lockfile --non-interactive'
            }
        }

        stage('Lint') {
            steps {
                sh 'yarn lint'
            }
        }

        stage('Test') {
            steps {
                sh 'yarn test'
            }
        }

        stage('Architecture Check') {
            steps {
                sh 'yarn architecture:check'
            }
        }

        stage('Build Application') {
            steps {
                sh 'yarn build'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh '''
                    docker build \
                        --pull \
                        --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
                        --tag "$IMAGE_REPOSITORY:$IMAGE_TAG" \
                        .
                '''
            }
        }

        stage('Push Docker Image') {
            when {
                not {
                    changeRequest()
                }
            }
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: env.REGISTRY_CREDENTIALS_ID,
                        usernameVariable: 'REGISTRY_USERNAME',
                        passwordVariable: 'REGISTRY_PASSWORD'
                    )
                ]) {
                    sh '''
                        set +x
                        printf '%s' "$REGISTRY_PASSWORD" \
                            | docker login "$DOCKER_REGISTRY" \
                                --username "$REGISTRY_USERNAME" \
                                --password-stdin
                        set -x

                        trap 'docker logout "$DOCKER_REGISTRY" >/dev/null 2>&1 || true' EXIT

                        docker push "$IMAGE_REPOSITORY:$IMAGE_TAG"

                        docker tag \
                            "$IMAGE_REPOSITORY:$IMAGE_TAG" \
                            "$IMAGE_REPOSITORY:$BRANCH_TAG"
                        docker push "$IMAGE_REPOSITORY:$BRANCH_TAG"

                        if [ "${BRANCH_NAME:-}" = 'main' ] || [ "${BRANCH_NAME:-}" = 'master' ]; then
                            docker tag \
                                "$IMAGE_REPOSITORY:$IMAGE_TAG" \
                                "$IMAGE_REPOSITORY:latest"
                            docker push "$IMAGE_REPOSITORY:latest"
                        fi
                    '''
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline completed for image: ${env.IMAGE_REPOSITORY}:${env.IMAGE_TAG}"
        }
    }
}
