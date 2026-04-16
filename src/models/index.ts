import { User } from "./User";
import { Book } from "./Book";

User.hasMany(Book, { foreignKey: "ownerId", as: "books" });
Book.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

export { User, Book };
