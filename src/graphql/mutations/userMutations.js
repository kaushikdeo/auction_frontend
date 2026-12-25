import { gql } from '@apollo/client';

export const GET_BOOKS = gql`
  query GetBooks {
  books {
    author
    title
  }
}
`;

export const LOGIN = gql`
mutation ($email: String!, $password: String!) {
  loginUser(email: $email, password: $password) {
    token
    requiresPasswordChange
    userData {
      email
      firstName
      lastName
      userId
      mustChangePassword
    }
  }
}
`

export const ADD_CONNECTIONS = gql`
mutation AddConnections($userIds: [String], $connectionBucket: [String]) {
  addConnections(userIds: $userIds, connectionBucket: $connectionBucket)
}
`

export const UPDATE_CONNECTION_BUCKET_TAGS = gql`
mutation UpdateConnectionBucketTags($connectionUserId: ID!, $connectionBucket: [String]!) {
  updateConnectionBucketTags(connectionUserId: $connectionUserId, connectionBucket: $connectionBucket)
}
`

export const ADD_CONNECTION_BUCKET_NAME = gql`
mutation AddConnectionBucketName($bucketName: String!) {
  addConnectionBucketName(bucketName: $bucketName)
}
`

export const CHANGE_PASSWORD = gql`
mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
  changePassword(currentPassword: $currentPassword, newPassword: $newPassword)
}
`

export const REMOVE_CONNECTION = gql`
mutation RemoveConnection($connectionUserId: ID!) {
  removeConnection(connectionUserId: $connectionUserId)
}
`

export const UPDATE_USER_INFO = gql`
mutation UpdateUserinfo($additionalUserInfoInput: AdditionalUserInfoInput) {
  updateUserinfo(additionalUserInfoInput: $additionalUserInfoInput) {
    userId
    age
    gender
    battingHand
    bowlingStyle
    role
  }
}
`

export const UPLOAD_USER_IMAGE = gql`
mutation UploadUserImage($imageUrl: String!) {
  uploadUserImage(imageUrl: $imageUrl)
}
`
export const UPLOAD_CUSTOM_USER_IMAGE = gql`
mutation UploadCustomUserImage($imageUrl: String!, $userId: String!) {
  uploadCustomUserImage(imageUrl: $imageUrl, userId: $userId){
      email
      firstName
      lastName
      userId
  }
}
`

export const REGISTER = gql`
  mutation($email: String!, $password: String!, $mobile: String!, $firstName: String!, $lastName: String!) {
  registerUser(email: $email, password: $password, mobile: $mobile, firstName: $firstName, lastName: $lastName) {
    token
    userData {
      auctions {
        auctionId
        auctionName
      }
      connections {
        user {
          userId
          firstName
          lastName
          email
        }
        connectionBucket
      }
      email
      firstName
      lastName
      mobile
      stats {
      battingStats {
        innings
        runs
        strikeRate
      }
      bowlingStats {
        economy
        wickets
        overs
      }
    }
      userId
    }
  }
}
`;