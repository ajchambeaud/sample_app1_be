import { User } from "./User";
import { Book } from "./Book";
import { Tag } from "./Tag";

User.hasMany(Book, { foreignKey: "ownerId", as: "books" });
Book.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

Book.belongsToMany(Tag, { through: "book_tags", as: "tags", foreignKey: "bookId", otherKey: "tagId" });
Tag.belongsToMany(Book, { through: "book_tags", as: "books", foreignKey: "tagId", otherKey: "bookId" });

export { User, Book, Tag };
