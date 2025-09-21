# Better-Auth Sequelize Adapter

This project contains a custom Sequelize adapter developed specifically for the Better-Auth authentication library.

## Features

- ✅ Full integration with Sequelize ORM
- ✅ PostgreSQL, MySQL, SQLite and other Sequelize-supported databases
- ✅ Field name mapping support (e.g., `email` -> `email_address`)
- ✅ All Better-Auth CRUD operations
- ✅ Operator support (eq, ne, in, not_in, contains, starts_with, ends_with)
- ✅ Sorting and pagination
- ⚠️ Transaction support (not yet implemented)

## Installation

```bash
npm install better-auth sequelize
```

Install the appropriate driver for your database:

```bash
# For PostgreSQL
npm install pg pg-hstore

# For MySQL
npm install mysql2

# For SQLite
npm install sqlite3
```

## Usage

### 1. Create Sequelize Connection

```typescript
import { Sequelize } from "sequelize";

const sequelize = new Sequelize("database_name", "username", "password", {
  host: "localhost",
  dialect: "postgres", // or mysql, sqlite, etc.
});
```

### 2. Import the Adapter

```typescript
import { SequelizeAdapter } from "./src/auth/adapter/sequelize-adapter";
```

### 3. Better-Auth Integration

```typescript
import { betterAuth } from "better-auth";
import { SequelizeAdapter } from "./src/auth/adapter/sequelize-adapter";

export const auth = betterAuth({
  database: SequelizeAdapter({
    sequelizeInstance: sequelize,
    usePlural: false, // Whether table names are plural
    debugLogs: true, // Enable debug logs
    supportsJSON: false, // JSON support
    supportsDates: true, // Date support
    supportsBooleans: true, // Boolean support
    supportsNumericIds: true, // Numeric ID support
  }),
  emailAndPassword: {
    enabled: true,
  },
  // Other Better-Auth configurations...
});
```

### 4. Define Database Models

The adapter expects the following Better-Auth models:

#### User Model

```typescript
// src/db/models/user.ts
import { DataTypes, Model } from "sequelize";

export class User extends Model {
  public id!: string;
  public email!: string;
  public name?: string;
  public emailVerified!: boolean;
  public image?: string;
  public createdAt!: Date;
  public updatedAt!: Date;
}

User.init(
  {
    id: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    emailVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    image: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "user",
  }
);
```

#### Session Model

```typescript
// src/db/models/session.ts
export class Session extends Model {
  public id!: string;
  public userId!: string;
  public expiresAt!: Date;
  public token!: string;
  public ipAddress?: string;
  public userAgent?: string;
  public createdAt!: Date;
  public updatedAt!: Date;
}
```

#### Account Model

```typescript
// src/db/models/account.ts
export class Account extends Model {
  public id!: string;
  public userId!: string;
  public accountId!: string;
  public providerId!: string;
  public accessToken?: string;
  public refreshToken?: string;
  public expiresAt?: Date;
  public createdAt!: Date;
  public updatedAt!: Date;
}
```

### 5. Field Name Mapping

If your database field names differ from those expected by Better-Auth, field mapping is automatically handled:

```typescript
// Example: email field is stored as email_address in database
const auth = betterAuth({
  database: SequelizeAdapter({
    sequelizeInstance: sequelize,
    // Field mapping is handled automatically
  }),
  // ...
});
```

## API Usage

Once the adapter is configured, you can use all Better-Auth functions:

```typescript
// User registration
const { data, error } = await auth.signUp.email({
  email: "user@example.com",
  password: "securePassword123",
  name: "John Doe",
});

// Sign in
const { data, error } = await auth.signIn.email({
  email: "user@example.com",
  password: "securePassword123",
});

// Sign out
await auth.signOut();

// Get user information
const session = await auth.api.getSession({
  headers: request.headers,
});
```

## Supported Operators

The adapter supports the following query operators:

- `eq` - Equals
- `ne` - Not equals
- `in` - In array
- `not_in` - Not in array
- `lt` - Less than
- `lte` - Less than or equal
- `gt` - Greater than
- `gte` - Greater than or equal
- `contains` - Contains (LIKE %value%)
- `starts_with` - Starts with
- `ends_with` - Ends with

## Known Limitations

- **Transaction Support**: Not yet implemented. Operations currently run sequentially.
- **Complex Queries**: Very complex nested queries may not be fully supported yet.

## Contributing

We welcome contributions to improve this Sequelize adapter! Here's how you can help:

### 🐛 Reporting Issues

If you encounter any problems or have suggestions for improvements:

1. **Check existing issues** first to avoid duplicates
2. **Provide detailed information** when creating a new issue:
   - Better-Auth version
   - Sequelize version
   - Database type and version
   - Node.js version
   - Steps to reproduce the issue
   - Expected vs actual behavior
   - Error messages or logs

### 🔧 Areas That Need Improvement

We're actively looking for contributions in these areas:

#### High Priority

- **Transaction Support**: Implement proper Sequelize transaction handling
- **Field Mapping**: Improve the field name conversion system for edge cases
- **Error Handling**: Better error messages and edge case handling
- **Performance**: Optimize query generation and execution

#### Medium Priority

- **Complex Queries**: Support for more advanced query patterns
- **Migration Tools**: Helper functions for database migrations
- **Type Safety**: Improve TypeScript definitions and type checking
- **Documentation**: Add more examples and use cases

#### Low Priority

- **Caching**: Implement query result caching
- **Monitoring**: Add performance metrics and logging
- **Testing**: Expand test coverage for edge cases

### 🚀 Development Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/auth-better_sequelizeorm.git
   cd auth-better_sequelizeorm
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up test database**

   ```bash
   # Make sure you have PostgreSQL running
   createdb better_auth_test
   ```

4. **Run tests**
   ```bash
   npm run test
   ```

### 📝 Code Guidelines

- **Follow TypeScript best practices**
- **Add tests** for new features or bug fixes
- **Update documentation** for any API changes
- **Use meaningful commit messages** following conventional commits
- **Ensure all tests pass** before submitting PR

### 🔍 Common Issues & Solutions

#### Field Mapping Problems

If you're experiencing field mapping issues:

- Check if your model field names match the expected Better-Auth schema
- Verify the `getFieldName` function is working correctly
- Test with the debug logs enabled

#### Test Failures

If tests are failing:

- Ensure your database is properly set up
- Check if all required environment variables are set
- Verify Sequelize models are properly initialized

#### Performance Issues

If you notice slow queries:

- Check if proper indexes are created
- Monitor the generated SQL queries with debug logs
- Consider implementing query optimization

### 📋 Pull Request Process

1. **Fork** this repository
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Make your changes** with proper tests
4. **Run the test suite** (`npm run test`)
5. **Update documentation** if needed
6. **Commit your changes** (`git commit -m 'Add amazing feature'`)
7. **Push to the branch** (`git push origin feature/amazing-feature`)
8. **Create a Pull Request** with:
   - Clear description of changes
   - Screenshots if UI-related
   - Testing instructions
   - Link to related issues

### 🤝 Code of Conduct

Please be respectful and constructive in all interactions. We're all here to learn and improve the adapter together.

### 💡 Feature Requests

Have an idea for a new feature? Please:

1. Check if it aligns with Better-Auth's philosophy
2. Create an issue with the "enhancement" label
3. Provide a detailed use case and expected behavior
4. Be open to discussion and feedback

## License

This project is licensed under the MIT License.

## Support

For issues or questions, please use GitHub Issues.
