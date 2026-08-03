import { User } from "./User";
import { Book } from "./Book";
import { Tag } from "./Tag";
import { Author } from "./Author";
import { Member } from "./Member";

User.hasMany(Book, { foreignKey: "ownerId", as: "books" });
Book.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

Book.belongsToMany(Tag, { through: "book_tags", as: "tags", foreignKey: "bookId", otherKey: "tagId" });
Tag.belongsToMany(Book, { through: "book_tags", as: "books", foreignKey: "tagId", otherKey: "bookId" });

Author.hasMany(Book, { foreignKey: "authorId", as: "books" });
Book.belongsTo(Author, { foreignKey: "authorId", as: "authorProfile" });

Author.belongsToMany(Tag, { through: "author_tags", as: "tags", foreignKey: "authorId", otherKey: "tagId" });
Tag.belongsToMany(Author, { through: "author_tags", as: "authors", foreignKey: "tagId", otherKey: "authorId" });

export { User, Book, Tag, Author, Member };
