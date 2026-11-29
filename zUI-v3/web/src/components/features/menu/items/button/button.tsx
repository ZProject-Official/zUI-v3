import Base, { ComponentProps } from "../base/base";
import "./button.scss";

const Button: React.FC<ComponentProps> = (props) => {
  return <Base {...props} properties={props.properties ?? { IsDisabled: false }} />;
};

export default Button;
